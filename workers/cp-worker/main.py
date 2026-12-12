import asyncio
import hmac
import json
import logging
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Optional

import boto3
import httpx
from botocore.config import Config
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from pydantic_settings import BaseSettings, SettingsConfigDict

try:
    import resource  # Linux/Unix only
except ImportError:
    resource = None

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("cp-worker")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    S3_ENDPOINT: str = ""
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_BUCKET: str = "vnoi"
    INTERNAL_API_SECRET: str = "change-me-internal-worker-secret-2026"
    SANDBOX_MODE: str = "BASIC"  # BASIC (Render Free) | ISOLATE (VPS/PC Linux)
    TEST_CACHE_DIR: str = "/tmp/vnoi_cp_tests"


settings = Settings()
app = FastAPI(title="VNOI CP Judge Worker", version="1.0.0")

# Sequential judging lock so 512MB Render Free container never OOMs during g++ compile
_judge_lock = asyncio.Lock()


def _s3():
    return boto3.client(
        "s3",
        endpoint_url=settings.S3_ENDPOINT,
        aws_access_key_id=settings.S3_ACCESS_KEY_ID,
        aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY,
        region_name="auto",
        config=Config(signature_version="s3v4"),
    )


def _load_test_cases(problem_slug: str, test_version: int, bundle_key: str) -> list[dict]:
    cache_dir = Path(settings.TEST_CACHE_DIR)
    cache_dir.mkdir(parents=True, exist_ok=True)
    cache_file = cache_dir / f"{problem_slug}_v{test_version}.json"
    if cache_file.exists():
        return json.loads(cache_file.read_text(encoding="utf-8"))

    resp = _s3().get_object(Bucket=settings.S3_BUCKET, Key=bundle_key)
    raw = resp["Body"].read().decode("utf-8")
    cache_file.write_text(raw, encoding="utf-8")
    return json.loads(raw)


def _normalize_output(text: str) -> str:
    lines = [line.rstrip() for line in text.replace("\r\n", "\n").split("\n")]
    while lines and lines[-1] == "":
        lines.pop()
    return "\n".join(lines)


def _make_preexec_limits(time_limit_s: float, memory_limit_mb: int):
    if resource is None:
        return None

    def _apply():
        cpu_sec = max(1, int(time_limit_s) + 1)
        resource.setrlimit(resource.RLIMIT_CPU, (cpu_sec, cpu_sec))
        mem_bytes = memory_limit_mb * 1024 * 1024
        try:
            resource.setrlimit(resource.RLIMIT_AS, (mem_bytes, mem_bytes))
        except Exception:
            pass
        # Limit output file creation to 32MB
        try:
            resource.setrlimit(resource.RLIMIT_FSIZE, (32 * 1024 * 1024, 32 * 1024 * 1024))
        except Exception:
            pass

    return _apply


def _run_judge_sync(job: "JudgeJob") -> dict:
    workdir = tempfile.mkdtemp(prefix=f"judge_{job.submission_id}_")
    try:
        test_cases = _load_test_cases(job.problem_slug, job.test_version, job.test_bundle_key)

        # 1. Compile step
        if job.language == "cpp":
            src_path = os.path.join(workdir, "main.cpp")
            bin_path = os.path.join(workdir, "main.exe" if os.name == "nt" else "main")
            Path(src_path).write_text(job.source_code, encoding="utf-8")

            comp = subprocess.run(
                ["g++", "-O2", "-std=c++17", src_path, "-o", bin_path],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=20,
                text=True,
            )
            if comp.returncode != 0:
                return {
                    "submission_id": job.submission_id,
                    "status": "DONE",
                    "verdict": "CE",
                    "score": 0.0,
                    "max_time_ms": 0,
                    "max_memory_kb": 0,
                    "compile_output": (comp.stderr or comp.stdout)[:4000],
                    "details": [],
                }
            run_cmd = [bin_path]
        elif job.language == "python":
            src_path = os.path.join(workdir, "main.py")
            Path(src_path).write_text(job.source_code, encoding="utf-8")
            run_cmd = [sys.executable, "-I", src_path]
        else:
            raise ValueError(f"Unsupported language: {job.language}")

        # 2. Execute each test case
        time_limit_s = max(0.2, job.time_limit_ms / 1000.0)
        # On Render Free shared CPU, give slightly generous wall clock buffer
        wall_timeout = time_limit_s + 1.0
        preexec = _make_preexec_limits(time_limit_s, job.memory_limit_mb) if os.name != "nt" else None

        details = []
        total_weight = sum(float(tc.get("score", 1.0)) for tc in test_cases) or 1.0
        earned_weight = 0.0
        max_time_ms = 0
        overall_verdict = "AC"

        for idx, tc in enumerate(test_cases, start=1):
            tc_input = tc.get("input", "")
            tc_expected = _normalize_output(tc.get("output", ""))
            tc_weight = float(tc.get("score", 1.0))

            t0 = time.perf_counter()
            try:
                proc = subprocess.run(
                    run_cmd,
                    input=tc_input,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    timeout=wall_timeout,
                    text=True,
                    cwd=workdir,
                    preexec_fn=preexec,
                )
                elapsed_ms = int((time.perf_counter() - t0) * 1000)
                max_time_ms = max(max_time_ms, elapsed_ms)

                if elapsed_ms > job.time_limit_ms:
                    verdict = "TLE"
                elif proc.returncode != 0:
                    verdict = "RE"
                else:
                    actual = _normalize_output(proc.stdout)
                    verdict = "AC" if actual == tc_expected else "WA"
            except subprocess.TimeoutExpired:
                elapsed_ms = job.time_limit_ms
                max_time_ms = max(max_time_ms, elapsed_ms)
                verdict = "TLE"

            if verdict == "AC":
                earned_weight += tc_weight
            elif overall_verdict == "AC":
                overall_verdict = verdict

            details.append({
                "test": idx,
                "verdict": verdict,
                "time_ms": elapsed_ms,
                "memory_kb": 0,
            })

            if job.scoring_mode == "ICPC" and verdict != "AC":
                break

        if job.scoring_mode == "ICPC":
            final_score = job.max_score if overall_verdict == "AC" else 0.0
        else:
            final_score = round((earned_weight / total_weight) * job.max_score, 2)

        return {
            "submission_id": job.submission_id,
            "status": "DONE",
            "verdict": overall_verdict,
            "score": final_score,
            "max_time_ms": max_time_ms,
            "max_memory_kb": 0,
            "compile_output": "",
            "details": details,
        }
    except Exception as e:
        logger.exception("CP Judge error for submission %s", job.submission_id)
        return {
            "submission_id": job.submission_id,
            "status": "ERROR",
            "verdict": "IE",
            "score": 0.0,
            "max_time_ms": 0,
            "max_memory_kb": 0,
            "compile_output": str(e)[:2000],
            "details": [],
        }
    finally:
        shutil.rmtree(workdir, ignore_errors=True)


class JudgeJob(BaseModel):
    submission_id: int
    problem_slug: str
    language: str
    source_code: str
    time_limit_ms: int = 1000
    memory_limit_mb: int = 256
    scoring_mode: str = "IOI"
    max_score: float = 100.0
    test_bundle_key: str
    test_version: int = 1
    callback_url: str


@app.get("/health")
async def health():
    return {"status": "ok", "service": "cp-judge-worker", "sandbox_mode": settings.SANDBOX_MODE}


@app.post("/judge")
async def judge(
    job: JudgeJob,
    x_internal_secret: Optional[str] = Header(default=None),
):
    if not x_internal_secret or not hmac.compare_digest(x_internal_secret, settings.INTERNAL_API_SECRET):
        raise HTTPException(status_code=401, detail="Unauthorized worker call")

    async with _judge_lock:
        result_payload = await asyncio.to_thread(_run_judge_sync, job)

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            job.callback_url,
            json=result_payload,
            headers={"X-Internal-Secret": settings.INTERNAL_API_SECRET},
        )
        if resp.status_code >= 400:
            logger.error("Callback failed (%s): %s", resp.status_code, resp.text)
            raise HTTPException(status_code=502, detail="Backend callback failed")

    return {"ok": True, "result": result_payload}
