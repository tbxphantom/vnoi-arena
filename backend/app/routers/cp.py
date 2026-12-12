import json
from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth import get_current_user, require_admin
from app.config import settings
from app.database import get_db
from app.models import CPProblem, CPSubmission, User
from app.services.leaderboard import compute_cp_leaderboard
from app.services.queue import dispatch_worker_job
from app.services.storage import upload_bytes

router = APIRouter(prefix="/api/cp", tags=["cp"])


class TestCaseItem(BaseModel):
    input: str
    output: str
    score: float = 10.0


class CPProblemCreate(BaseModel):
    contest_id: Optional[int] = None
    slug: str
    title: str
    statement_md: str
    sample_input: str = ""
    sample_output: str = ""
    time_limit_ms: int = 1000
    memory_limit_mb: int = 256
    scoring_mode: str = "IOI"  # ICPC | IOI
    max_score: float = 100.0
    test_cases: list[TestCaseItem]


class CPSubmitRequest(BaseModel):
    language: str  # cpp | python
    source_code: str


@router.get("/problems")
async def list_cp_problems(db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CPProblem).order_by(CPProblem.id.asc()))
    probs = res.scalars().all()
    return [
        {
            "id": p.id,
            "contest_id": p.contest_id,
            "slug": p.slug,
            "title": p.title,
            "time_limit_ms": p.time_limit_ms,
            "memory_limit_mb": p.memory_limit_mb,
            "scoring_mode": p.scoring_mode,
            "max_score": p.max_score,
        }
        for p in probs
    ]


@router.get("/problems/{slug}")
async def get_cp_problem(slug: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CPProblem).where(CPProblem.slug == slug))
    p = res.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="CP Problem not found")
    return {
        "id": p.id,
        "contest_id": p.contest_id,
        "slug": p.slug,
        "title": p.title,
        "statement_md": p.statement_md,
        "sample_input": p.sample_input,
        "sample_output": p.sample_output,
        "time_limit_ms": p.time_limit_ms,
        "memory_limit_mb": p.memory_limit_mb,
        "scoring_mode": p.scoring_mode,
        "max_score": p.max_score,
    }


@router.post("/problems")
async def create_cp_problem(
    body: CPProblemCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    existing = await db.execute(select(CPProblem).where(CPProblem.slug == body.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Problem slug already exists")
    if not body.test_cases:
        raise HTTPException(status_code=400, detail="At least 1 test case is required")

    bundle_key = f"private/cp_tests/{body.slug}_v1.json"
    bundle_bytes = json.dumps([tc.model_dump() for tc in body.test_cases]).encode("utf-8")
    upload_bytes(bundle_key, bundle_bytes, content_type="application/json")

    prob = CPProblem(
        contest_id=body.contest_id,
        slug=body.slug.strip(),
        title=body.title.strip(),
        statement_md=body.statement_md,
        sample_input=body.sample_input,
        sample_output=body.sample_output,
        time_limit_ms=body.time_limit_ms,
        memory_limit_mb=body.memory_limit_mb,
        scoring_mode=body.scoring_mode.upper(),
        max_score=body.max_score,
        test_bundle_key=bundle_key,
        test_version=1,
    )
    db.add(prob)
    await db.commit()
    await db.refresh(prob)
    return {"id": prob.id, "slug": prob.slug, "test_bundle_key": bundle_key}


async def _dispatch_cp_job(payload: dict):
    try:
        await dispatch_worker_job(f"{settings.CP_WORKER_URL.rstrip('/')}/judge", payload)
    except Exception as e:
        import logging
        logging.getLogger(__name__).error("Failed dispatching CP job %s: %s", payload.get("submission_id"), e)


@router.post("/problems/{slug}/submit")
async def submit_cp_solution(
    slug: str,
    body: CPSubmitRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    lang = body.language.lower().strip()
    if lang not in ("cpp", "python"):
        raise HTTPException(status_code=400, detail="Supported languages: cpp, python")
    if not body.source_code.strip():
        raise HTTPException(status_code=400, detail="Source code cannot be empty")
    if len(body.source_code) > 100_000:
        raise HTTPException(status_code=400, detail="Source code too large (max 100KB)")

    res = await db.execute(select(CPProblem).where(CPProblem.slug == slug))
    prob = res.scalar_one_or_none()
    if not prob:
        raise HTTPException(status_code=404, detail="CP Problem not found")

    sub = CPSubmission(
        problem_id=prob.id,
        user_id=user.id,
        language=lang,
        source_code=body.source_code,
        status="PENDING",
        verdict="PENDING",
    )
    db.add(sub)
    await db.commit()
    await db.refresh(sub)

    job_payload = {
        "submission_id": sub.id,
        "problem_slug": prob.slug,
        "language": lang,
        "source_code": body.source_code,
        "time_limit_ms": prob.time_limit_ms,
        "memory_limit_mb": prob.memory_limit_mb,
        "scoring_mode": prob.scoring_mode,
        "max_score": prob.max_score,
        "test_bundle_key": prob.test_bundle_key,
        "test_version": prob.test_version,
        "callback_url": f"{settings.BACKEND_PUBLIC_URL.rstrip('/')}/api/internal/cp-result",
    }
    background_tasks.add_task(_dispatch_cp_job, job_payload)

    return {
        "id": sub.id,
        "status": sub.status,
        "verdict": sub.verdict,
        "created_at": sub.created_at.isoformat(),
    }


@router.get("/submissions")
async def list_cp_submissions(
    problem_slug: Optional[str] = None,
    limit: int = 30,
    db: AsyncSession = Depends(get_db),
):
    q = (
        select(CPSubmission)
        .options(selectinload(CPSubmission.user), selectinload(CPSubmission.problem))
        .order_by(CPSubmission.id.desc())
        .limit(min(limit, 100))
    )
    if problem_slug:
        q = q.join(CPProblem).where(CPProblem.slug == problem_slug)

    res = await db.execute(q)
    subs = res.scalars().all()
    return [
        {
            "id": s.id,
            "problem_slug": s.problem.slug if s.problem else "",
            "problem_title": s.problem.title if s.problem else "",
            "username": s.user.username if s.user else "",
            "language": s.language,
            "status": s.status,
            "verdict": s.verdict,
            "score": s.score,
            "max_time_ms": s.max_time_ms,
            "max_memory_kb": s.max_memory_kb,
            "created_at": s.created_at.isoformat(),
        }
        for s in subs
    ]


@router.get("/submissions/{sub_id}")
async def get_cp_submission(sub_id: int, db: AsyncSession = Depends(get_db)):
    res = await db.execute(
        select(CPSubmission)
        .options(selectinload(CPSubmission.user), selectinload(CPSubmission.problem))
        .where(CPSubmission.id == sub_id)
    )
    s = res.scalar_one_or_none()
    if not s:
        raise HTTPException(status_code=404, detail="Submission not found")
    return {
        "id": s.id,
        "problem_slug": s.problem.slug if s.problem else "",
        "username": s.user.username if s.user else "",
        "language": s.language,
        "source_code": s.source_code,
        "status": s.status,
        "verdict": s.verdict,
        "score": s.score,
        "max_time_ms": s.max_time_ms,
        "max_memory_kb": s.max_memory_kb,
        "compile_output": s.compile_output,
        "details": s.details_json,
        "created_at": s.created_at.isoformat(),
    }


@router.get("/leaderboard")
async def cp_leaderboard(contest_id: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    return await compute_cp_leaderboard(db, contest_id=contest_id)
