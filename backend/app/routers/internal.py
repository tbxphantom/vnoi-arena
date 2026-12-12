from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import verify_internal_secret
from app.database import get_db
from app.models import AISubmission, CPSubmission
from app.services.leaderboard import invalidate_ai_leaderboard_cache

router = APIRouter(prefix="/api/internal", tags=["internal"])


class AIResultCallback(BaseModel):
    submission_id: int
    status: str  # SCORED | ERROR
    public_raw_score: Optional[float] = None
    private_raw_score: Optional[float] = None
    error_message: str = ""


class CPResultCallback(BaseModel):
    submission_id: int
    status: str  # DONE | ERROR
    verdict: str  # AC | WA | TLE | MLE | RE | CE | IE
    score: float = 0.0
    max_time_ms: int = 0
    max_memory_kb: int = 0
    compile_output: str = ""
    details: list[dict[str, Any]] = []


@router.post("/ai-result")
async def receive_ai_result(
    body: AIResultCallback,
    db: AsyncSession = Depends(get_db),
    _: bool = Depends(verify_internal_secret),
):
    res = await db.execute(select(AISubmission).where(AISubmission.id == body.submission_id))
    sub = res.scalar_one_or_none()
    if not sub:
        raise HTTPException(status_code=404, detail="AI Submission not found")

    sub.status = body.status
    sub.error_message = body.error_message
    if body.status == "SCORED":
        sub.public_raw_score = body.public_raw_score
        sub.private_raw_score = body.private_raw_score
    await db.commit()
    await invalidate_ai_leaderboard_cache(sub.problem_id)
    return {"ok": True}


@router.post("/cp-result")
async def receive_cp_result(
    body: CPResultCallback,
    db: AsyncSession = Depends(get_db),
    _: bool = Depends(verify_internal_secret),
):
    res = await db.execute(select(CPSubmission).where(CPSubmission.id == body.submission_id))
    sub = res.scalar_one_or_none()
    if not sub:
        raise HTTPException(status_code=404, detail="CP Submission not found")

    sub.status = body.status
    sub.verdict = body.verdict
    sub.score = body.score
    sub.max_time_ms = body.max_time_ms
    sub.max_memory_kb = body.max_memory_kb
    sub.compile_output = body.compile_output
    sub.details_json = body.details
    await db.commit()
    return {"ok": True}
