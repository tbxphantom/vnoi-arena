"""
Unified single-binary entrypoint for VNOI Arena (Backend Core + AI Eval + CP Judge).
Stateless: zero local DB, zero local file storage (uses Neon PostgreSQL, Upstash Redis, Cloudflare R2).
CP Judge executes in RAM (/dev/shm) and cleans up immediately.
"""
import asyncio
import hmac
import io
import json
import logging
import os
import shutil
import subprocess
import sys
import tempfile
import time
from typing import Optional

import httpx
import numpy as np
import polars as pl
import uvicorn
from fastapi import Header, HTTPException
from pydantic import BaseModel

# Ensure bundled app package is importable under PyInstaller
if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
    sys.path.insert(0, sys._MEIPASS)

from app.config import settings
from app.database import AsyncSessionLocal
from app.main import app
from app.models import AISubmission, CPSubmission
from app.services import queue as queue_service
from app.services.leaderboard import invalidate_ai_leaderboard_cache
from app.services.storage import download_bytes
from sqlalchemy import select

try:
    import resource
except ImportError:
    resource = None

logger = logging.getLogger("vnoi-unified")
_cp_lock = asyncio.Lock()


# ===================== AI EVAL ENGINE (IN-PROCESS, RAM-ONLY) =====================
def _compute_metric(y_true: np.ndarray, y_pred: np.ndarray, metric: str) -> float:
    m = metric.upper()
    if len(y_true) == 0:
        raise ValueError("Empty split encountered during evaluation")
    if m == "ACCURACY":
        return float(np.mean(y_true == y_pred))
    if m == "F1":
        classes = np.unique(np.concatenate([y_true, y_pred]))
        if len(classes) <= 2 and set(classes).issubset({0, 1}):
            tp = np.sum((y_true == 1) & (y_pred == 1))
            fp = np.sum((y_true == 0) & (y_pred == 1))
            fn = np.sum((y_true == 1) & (y_pred == 0))
            denom = 2 * tp + fp + fn
            return float((2 * tp) / denom) if denom > 0 else 0.0
        f1s = []
        for c in classes:
            tp = np.sum((y_true == c) & (y_pred == c))
            fp = np.sum((y_true != c) & (y_pred == c))
            fn = np.sum((y_true == c) & (y_pred != c))
            denom = 2 * tp + fp + fn
            f1s.append((2 * tp) / denom if denom > 0 else 0.0)
        return float(np.mean(f1s))

    y_true_f = y_true.astype(np.float64)
    y_pred_f = y_pred.astype(np.float64)
    if m == "RMSE":
        return float(np.sqrt(np.mean((y_true_f - y_pred_f) ** 2)))
    if m == "MAE":
        return float(np.mean(np.abs(y_true_f - y_pred_f)))
    if m == "LOGLOSS":
        eps = 1e-15
        p = np.clip(y_pred_f, eps, 1.0 - eps)
        return float(-np.mean(y_true_f * np.log(p) + (1.0 - y_true_f) * np.log(1.0 - p)))
    if m == "ROC_AUC":
        pos = y_true_f == 1
        n_pos = int(np.sum(pos))
        n_neg = len(y_true_f) - n_pos
        if n_pos == 0 or n_neg == 0:
            return 0.5
        order = np.argsort(y_pred_f)
        ranks = np.empty_like(order, dtype=np.float64)
        sorted_scores = y_pred_f[order]
        i, n = 0, len(sorted_scores)
        while i < n:
            j = i
            while j + 1 < n and sorted_scores[j + 1] == sorted_scores[i]:
                j += 1
            ranks[order[i : j + 1]] = 0.5 * (i + j) + 1.0
            i = j + 1
        return float((np.sum(ranks[pos]) - n_pos * (n_pos + 1) / 2.0) / (n_pos * n_neg))
    raise ValueError(f"Unsupported metric: {metric}")


class EvalJob(BaseModel):
    submission_id: int
    submission_key: str
    ground_truth_key: str
    metric: str
    id_column: str = "id"
    target_column: str = "target"
    callback_url: str


@app.post("/evaluate")
async def evaluate_ai(
    job: EvalJob,
    x_internal_secret: Optional[str] = Header(default=None),
):
    if not x_internal_secret or not hmac.compare_digest(x_internal_secret, settings.INTERNAL_API_SECRET):
        raise HTTPException(status_code=401, detail="Unauthorized")

    result_payload = {
        "submission_id": job.submission_id,
        "status": "ERROR",
        "public_raw_score": None,
        "private_raw_score": None,
        "error_message": "",
    }
    try:
        gt_df = pl.read_csv(io.BytesIO(download_bytes(job.ground_truth_key)))
        sub_df = pl.read_csv(io.BytesIO(download_bytes(job.submission_key)))

        for col in (job.id_column, job.target_column):
            if col not in sub_df.columns:
                raise ValueError(f"Missing column '{col}'. Found: {sub_df.columns}")
        if sub_df[job.target_column].null_count() > 0:
            raise ValueError(f"Column '{job.target_column}' contains null values")

        gt_cast = gt_df.with_columns(pl.col(job.id_column).cast(pl.Utf8))
        sub_cast = sub_df.select([
            pl.col(job.id_column).cast(pl.Utf8),
            pl.col(job.target_column).alias("__pred__"),
        ])
        if sub_cast[job.id_column].n_unique() != sub_cast.height:
            raise ValueError(f"Duplicate IDs in '{job.id_column}'")

        joined = gt_cast.join(sub_cast, on=job.id_column, how="inner")
        if joined.height == 0:
            raise ValueError("No submission IDs matched ground truth")

        preds_all = joined["__pred__"].to_numpy()
        if np.issubdtype(preds_all.dtype, np.floating) and not np.all(np.isfinite(preds_all)):
            raise ValueError("Submission contains NaN or Inf values")

        pub_score = None
        priv_score = None

        if "usage" in gt_cast.columns:
            gt_pub_cnt = gt_cast.filter(pl.col("usage").str.to_lowercase() == "public").height
            gt_priv_cnt = gt_cast.filter(pl.col("usage").str.to_lowercase() == "private").height
            pub_df = joined.filter(pl.col("usage").str.to_lowercase() == "public")
            priv_df = joined.filter(pl.col("usage").str.to_lowercase() == "private")

            if gt_pub_cnt > 0 and pub_df.height == gt_pub_cnt:
                pub_score = round(_compute_metric(pub_df[job.target_column].to_numpy(), pub_df["__pred__"].to_numpy(), job.metric), 6)
            if gt_priv_cnt > 0 and priv_df.height == gt_priv_cnt:
                priv_score = round(_compute_metric(priv_df[job.target_column].to_numpy(), priv_df["__pred__"].to_numpy(), job.metric), 6)

            if pub_score is None and priv_score is None:
                raise ValueError(
                    f"ID coverage mismatch: matched {pub_df.height}/{gt_pub_cnt} Public IDs and {priv_df.height}/{gt_priv_cnt} Private IDs"
                )
        else:
            if joined.height != gt_df.height:
                raise ValueError(f"Row count mismatch: matched {joined.height}/{gt_df.height}")
            s = round(_compute_metric(joined[job.target_column].to_numpy(), joined["__pred__"].to_numpy(), job.metric), 6)
            pub_score, priv_score = s, s

        result_payload = {
            "submission_id": job.submission_id,
            "status": "SCORED",
            "public_raw_score": pub_score,
            "private_raw_score": priv_score,
            "error_message": "",
        }
    except Exception as e:
        logger.exception("AI eval failed: %s", e)
        result_payload["error_message"] = str(e)[:500]

    async with AsyncSessionLocal() as db:
        res = await db.execute(select(AISubmission).where(AISubmission.id == job.submission_id))
        sub = res.scalar_one_or_none()
        if sub:
            sub.status = result_payload["status"]
            sub.error_message = result_payload["error_message"]
            if result_payload["status"] == "SCORED":
                sub.public_raw_score = result_payload["public_raw_score"]
                sub.private_raw_score = result_payload["private_raw_score"]
            await db.commit()
            await invalidate_ai_leaderboard_cache(sub.problem_id)
    return {"ok": True, "result": result_payload}


# ===================== CP JUDGE ENGINE (RAM-ONLY /dev/shm) =====================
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


def _norm_out(text: str) -> str:
    lines = [l.rstrip() for l in text.replace("\r\n", "\n").split("\n")]
    while lines and lines[-1] == "":
        lines.pop()
    return "\n".join(lines)


def _preexec(time_limit_s: float, memory_limit_mb: int):
    if resource is None:
        return None

    def _apply():
        cpu_sec = max(1, int(time_limit_s) + 1)
        resource.setrlimit(resource.RLIMIT_CPU, (cpu_sec, cpu_sec))
        mem = memory_limit_mb * 1024 * 1024
        try:
            resource.setrlimit(resource.RLIMIT_AS, (mem, mem))
        except Exception:
            pass
        try:
            resource.setrlimit(resource.RLIMIT_FSIZE, (32 * 1024 * 1024, 32 * 1024 * 1024))
        except Exception:
            pass

    return _apply


def _run_cp_sync(job: JudgeJob) -> dict:
    # Execute strictly in RAM (/dev/shm) so zero data ever touches VPS disk
    ram_base = "/dev/shm" if os.path.isdir("/dev/shm") else None
    workdir = tempfile.mkdtemp(prefix=f"vnoi_cp_{job.submission_id}_", dir=ram_base)
    try:
        test_cases = json.loads(download_bytes(job.test_bundle_key).decode("utf-8"))

        if job.language == "cpp":
            src = os.path.join(workdir, "main.cpp")
            out_bin = os.path.join(workdir, "main")
            with open(src, "w", encoding="utf-8") as f:
                f.write(job.source_code)
            comp = subprocess.run(
                ["g++", "-O2", "-std=c++17", src, "-o", out_bin],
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
            run_cmd = [out_bin]
        elif job.language == "python":
            src = os.path.join(workdir, "main.py")
            with open(src, "w", encoding="utf-8") as f:
                f.write(job.source_code)
            py_bin = shutil.which("python3") or sys.executable
            run_cmd = [py_bin, "-I", src]
        else:
            raise ValueError(f"Unsupported language: {job.language}")

        tl_s = max(0.2, job.time_limit_ms / 1000.0)
        preexec = _preexec(tl_s, job.memory_limit_mb) if os.name != "nt" else None

        details = []
        total_w = sum(float(tc.get("score", 1.0)) for tc in test_cases) or 1.0
        earned_w = 0.0
        max_time_ms = 0
        overall = "AC"

        for idx, tc in enumerate(test_cases, start=1):
            t0 = time.perf_counter()
            try:
                proc = subprocess.run(
                    run_cmd,
                    input=tc.get("input", ""),
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    timeout=tl_s + 0.5,
                    text=True,
                    cwd=workdir,
                    preexec_fn=preexec,
                )
                ms = int((time.perf_counter() - t0) * 1000)
                max_time_ms = max(max_time_ms, ms)
                if ms > job.time_limit_ms:
                    v = "TLE"
                elif proc.returncode != 0:
                    v = "RE"
                else:
                    v = "AC" if _norm_out(proc.stdout) == _norm_out(tc.get("output", "")) else "WA"
            except subprocess.TimeoutExpired:
                ms = job.time_limit_ms
                max_time_ms = max(max_time_ms, ms)
                v = "TLE"

            if v == "AC":
                earned_w += float(tc.get("score", 1.0))
            elif overall == "AC":
                overall = v
            details.append({"test": idx, "verdict": v, "time_ms": ms, "memory_kb": 0})
            if job.scoring_mode == "ICPC" and v != "AC":
                break

        score = (job.max_score if overall == "AC" else 0.0) if job.scoring_mode == "ICPC" else round((earned_w / total_w) * job.max_score, 2)
        return {
            "submission_id": job.submission_id,
            "status": "DONE",
            "verdict": overall,
            "score": score,
            "max_time_ms": max_time_ms,
            "max_memory_kb": 0,
            "compile_output": "",
            "details": details,
        }
    except Exception as e:
        logger.exception("CP judge error: %s", e)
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


@app.post("/judge")
async def judge_cp(
    job: JudgeJob,
    x_internal_secret: Optional[str] = Header(default=None),
):
    if not x_internal_secret or not hmac.compare_digest(x_internal_secret, settings.INTERNAL_API_SECRET):
        raise HTTPException(status_code=401, detail="Unauthorized")
    async with _cp_lock:
        result_payload = await asyncio.to_thread(_run_cp_sync, job)
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(CPSubmission).where(CPSubmission.id == job.submission_id))
        sub = res.scalar_one_or_none()
        if sub:
            sub.status = result_payload["status"]
            sub.verdict = result_payload["verdict"]
            sub.score = result_payload["score"]
            sub.max_time_ms = result_payload["max_time_ms"]
            sub.max_memory_kb = result_payload["max_memory_kb"]
            sub.compile_output = result_payload["compile_output"]
            sub.details_json = result_payload["details"]
            await db.commit()
    return {"ok": True, "result": result_payload}


# Hook in-process worker dispatch (zero network hop, zero self-signed loopback)
async def _inprocess_dispatch(target_url: str, payload: dict) -> dict:
    if target_url.rstrip("/").endswith("/evaluate"):
        return await evaluate_ai(EvalJob(**payload), x_internal_secret=settings.INTERNAL_API_SECRET)
    if target_url.rstrip("/").endswith("/judge"):
        return await judge_cp(JudgeJob(**payload), x_internal_secret=settings.INTERNAL_API_SECRET)
    raise RuntimeError(f"Unknown internal target: {target_url}")


queue_service.dispatch_worker_job = _inprocess_dispatch
import app.routers.ai as _ai_router
import app.routers.cp as _cp_router
_ai_router.dispatch_worker_job = _inprocess_dispatch
_cp_router.dispatch_worker_job = _inprocess_dispatch


if __name__ == "__main__":
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "443"))
    ssl_cert = os.getenv("SSL_CERTFILE") or None
    ssl_key = os.getenv("SSL_KEYFILE") or None
    uvicorn.run(
        app,
        host=host,
        port=port,
        ssl_certfile=ssl_cert,
        ssl_keyfile=ssl_key,
        log_level="info",
    )
