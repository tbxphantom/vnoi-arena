import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth import get_current_user, require_admin
from app.config import settings
from app.database import get_db
from app.models import AIProblem, AISubmission, Contest, User
from app.services.leaderboard import compute_ai_leaderboard, invalidate_ai_leaderboard_cache
from app.services.queue import dispatch_worker_job
from app.services.storage import generate_presigned_get, generate_presigned_put, upload_bytes

router = APIRouter(prefix="/api/ai", tags=["ai-arena"])


class PresignRequest(BaseModel):
    filename: str = "submission.csv"
    note: str = ""


class SelectToggleRequest(BaseModel):
    is_selected: bool


async def _get_contest_phase(db: AsyncSession, contest_id: Optional[int]) -> str:
    if not contest_id:
        return "PUBLIC"
    res = await db.execute(select(Contest).where(Contest.id == contest_id))
    c = res.scalar_one_or_none()
    return c.phase if c else "PUBLIC"


async def _check_daily_limit(db: AsyncSession, user_id: int, problem: AIProblem):
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    count_res = await db.execute(
        select(func.count(AISubmission.id)).where(
            AISubmission.problem_id == problem.id,
            AISubmission.user_id == user_id,
            AISubmission.status != "ERROR",
            AISubmission.created_at >= today_start,
        )
    )
    used_today = count_res.scalar() or 0
    if used_today >= problem.daily_limit:
        raise HTTPException(
            status_code=429,
            detail=f"Daily submission limit reached ({used_today}/{problem.daily_limit})",
        )


async def _dispatch_ai_job(payload: dict):
    try:
        await dispatch_worker_job(f"{settings.AI_WORKER_URL.rstrip('/')}/evaluate", payload)
    except Exception as e:
        import logging
        logging.getLogger(__name__).error("Failed dispatching AI job %s: %s", payload.get("submission_id"), e)


@router.get("/problems")
async def list_ai_problems(db: AsyncSession = Depends(get_db)):
    res = await db.execute(
        select(AIProblem).options(selectinload(AIProblem.contest)).order_by(AIProblem.id.asc())
    )
    probs = res.scalars().all()
    return [
        {
            "id": p.id,
            "contest_id": p.contest_id,
            "contest_slug": p.contest.slug if p.contest else None,
            "phase": p.contest.phase if p.contest else "PUBLIC",
            "slug": p.slug,
            "title": p.title,
            "metric": p.metric,
            "direction": p.direction,
            "norm_method": p.norm_method,
            "baseline_score": p.baseline_score,
            "daily_limit": p.daily_limit,
            "max_selected": p.max_selected,
        }
        for p in probs
    ]


@router.get("/problems/{slug}")
async def get_ai_problem(slug: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(
        select(AIProblem).options(selectinload(AIProblem.contest)).where(AIProblem.slug == slug)
    )
    p = res.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="AI Problem not found")

    phase = p.contest.phase if p.contest else "PUBLIC"
    private_unlocked = phase == "PRIVATE_REVEALED"

    dataset_url = generate_presigned_get(p.dataset_key) if p.dataset_key else None
    train_url = generate_presigned_get(p.train_key) if p.train_key else None
    public_test_url = generate_presigned_get(p.public_test_key) if p.public_test_key else dataset_url
    private_test_url = (
        generate_presigned_get(p.private_test_key)
        if (private_unlocked and p.private_test_key)
        else None
    )
    sample_sub_url = generate_presigned_get(p.sample_sub_key) if p.sample_sub_key else None

    return {
        "id": p.id,
        "contest_id": p.contest_id,
        "contest_slug": p.contest.slug if p.contest else None,
        "phase": phase,
        "private_unlocked": private_unlocked,
        "slug": p.slug,
        "title": p.title,
        "description_md": p.description_md,
        "metric": p.metric,
        "direction": p.direction,
        "norm_method": p.norm_method,
        "baseline_score": p.baseline_score,
        "max_norm_score": p.max_norm_score,
        "daily_limit": p.daily_limit,
        "max_selected": p.max_selected,
        "id_column": p.id_column,
        "target_column": p.target_column,
        "dataset_url": dataset_url,
        "train_url": train_url,
        "public_test_url": public_test_url,
        "private_test_url": private_test_url,
        "has_private_test": bool(p.private_test_key),
        "sample_sub_url": sample_sub_url,
    }


@router.post("/problems")
async def create_ai_problem(
    slug: str = Form(...),
    title: str = Form(...),
    description_md: str = Form(""),
    contest_id: Optional[int] = Form(None),
    metric: str = Form("ACCURACY"),
    direction: str = Form("MAX"),
    norm_method: str = Form("BASELINE_TO_BEST"),
    baseline_score: float = Form(0.0),
    daily_limit: int = Form(10),
    max_selected: int = Form(2),
    id_column: str = Form("id"),
    target_column: str = Form("target"),
    ground_truth_file: UploadFile = File(...),
    dataset_file: Optional[UploadFile] = File(None),
    train_file: Optional[UploadFile] = File(None),
    public_test_file: Optional[UploadFile] = File(None),
    private_test_file: Optional[UploadFile] = File(None),
    sample_sub_file: Optional[UploadFile] = File(None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    existing = await db.execute(select(AIProblem).where(AIProblem.slug == slug))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="AI Problem slug already exists")

    gt_bytes = await ground_truth_file.read()
    gt_key = f"private/ai_ground_truth/{slug}/solution.csv"
    upload_bytes(gt_key, gt_bytes, content_type="text/csv")

    ds_key = ""
    if dataset_file:
        ds_bytes = await dataset_file.read()
        ds_key = f"public/ai_datasets/{slug}/{dataset_file.filename}"
        upload_bytes(ds_key, ds_bytes, content_type=dataset_file.content_type or "application/octet-stream")

    train_key = ""
    if train_file:
        train_key = f"public/ai_datasets/{slug}/train.csv"
        upload_bytes(train_key, await train_file.read(), content_type="text/csv")

    pub_test_key = ""
    if public_test_file:
        pub_test_key = f"public/ai_datasets/{slug}/test_public.csv"
        upload_bytes(pub_test_key, await public_test_file.read(), content_type="text/csv")

    priv_test_key = ""
    if private_test_file:
        priv_test_key = f"private/ai_datasets/{slug}/test_private.csv"
        upload_bytes(priv_test_key, await private_test_file.read(), content_type="text/csv")

    sample_key = ""
    if sample_sub_file:
        ss_bytes = await sample_sub_file.read()
        sample_key = f"public/ai_datasets/{slug}/sample_submission.csv"
        upload_bytes(sample_key, ss_bytes, content_type="text/csv")

    prob = AIProblem(
        contest_id=contest_id,
        slug=slug.strip(),
        title=title.strip(),
        description_md=description_md,
        metric=metric.upper(),
        direction=direction.upper(),
        norm_method=norm_method.upper(),
        baseline_score=baseline_score,
        daily_limit=daily_limit,
        max_selected=max_selected,
        id_column=id_column.strip(),
        target_column=target_column.strip(),
        dataset_key=ds_key,
        train_key=train_key,
        public_test_key=pub_test_key,
        private_test_key=priv_test_key,
        sample_sub_key=sample_key,
        ground_truth_key=gt_key,
    )
    db.add(prob)
    await db.commit()
    await db.refresh(prob)
    return {"id": prob.id, "slug": prob.slug}


@router.post("/problems/{slug}/presign")
async def presign_ai_submission(
    slug: str,
    body: PresignRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(select(AIProblem).where(AIProblem.slug == slug))
    prob = res.scalar_one_or_none()
    if not prob:
        raise HTTPException(status_code=404, detail="AI Problem not found")

    await _check_daily_limit(db, user.id, prob)

    file_key = f"private/ai_submissions/{prob.slug}/{user.id}/{uuid.uuid4().hex}.csv"
    sub = AISubmission(
        problem_id=prob.id,
        user_id=user.id,
        file_key=file_key,
        filename=body.filename,
        note=body.note[:250],
        status="UPLOADING",
    )
    db.add(sub)
    await db.commit()
    await db.refresh(sub)

    upload_url = generate_presigned_put(file_key, content_type="text/csv")
    return {
        "submission_id": sub.id,
        "upload_url": upload_url,
        "file_key": file_key,
    }


@router.post("/submissions/{sub_id}/confirm")
async def confirm_ai_submission(
    sub_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(
        select(AISubmission).options(selectinload(AISubmission.problem)).where(AISubmission.id == sub_id)
    )
    sub = res.scalar_one_or_none()
    if not sub or sub.user_id != user.id:
        raise HTTPException(status_code=404, detail="Submission not found")

    sub.status = "PENDING"
    await db.commit()

    prob = sub.problem
    payload = {
        "submission_id": sub.id,
        "submission_key": sub.file_key,
        "ground_truth_key": prob.ground_truth_key,
        "metric": prob.metric,
        "id_column": prob.id_column,
        "target_column": prob.target_column,
        "callback_url": f"{settings.BACKEND_PUBLIC_URL.rstrip('/')}/api/internal/ai-result",
    }
    background_tasks.add_task(_dispatch_ai_job, payload)
    return {"id": sub.id, "status": sub.status}


@router.post("/problems/{slug}/upload")
async def direct_upload_ai_submission(
    slug: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    note: str = Form(""),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Convenient direct upload endpoint (works even without R2 CORS configured)."""
    res = await db.execute(select(AIProblem).where(AIProblem.slug == slug))
    prob = res.scalar_one_or_none()
    if not prob:
        raise HTTPException(status_code=404, detail="AI Problem not found")

    await _check_daily_limit(db, user.id, prob)

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large for direct upload (use presign for >25MB)")

    file_key = f"private/ai_submissions/{prob.slug}/{user.id}/{uuid.uuid4().hex}.csv"
    upload_bytes(file_key, content, content_type="text/csv")

    sub = AISubmission(
        problem_id=prob.id,
        user_id=user.id,
        file_key=file_key,
        filename=file.filename or "submission.csv",
        note=note[:250],
        status="PENDING",
    )
    db.add(sub)
    await db.commit()
    await db.refresh(sub)

    payload = {
        "submission_id": sub.id,
        "submission_key": sub.file_key,
        "ground_truth_key": prob.ground_truth_key,
        "metric": prob.metric,
        "id_column": prob.id_column,
        "target_column": prob.target_column,
        "callback_url": f"{settings.BACKEND_PUBLIC_URL.rstrip('/')}/api/internal/ai-result",
    }
    background_tasks.add_task(_dispatch_ai_job, payload)
    return {"id": sub.id, "status": sub.status, "filename": sub.filename}


@router.get("/problems/{slug}/my-submissions")
async def my_ai_submissions(
    slug: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(select(AIProblem).where(AIProblem.slug == slug))
    prob = res.scalar_one_or_none()
    if not prob:
        raise HTTPException(status_code=404, detail="AI Problem not found")

    phase = await _get_contest_phase(db, prob.contest_id)
    private_unlocked = phase == "PRIVATE_REVEALED"

    s_res = await db.execute(
        select(AISubmission)
        .where(AISubmission.problem_id == prob.id, AISubmission.user_id == user.id)
        .order_by(AISubmission.id.desc())
        .limit(100)
    )
    subs = s_res.scalars().all()
    return [
        {
            "id": s.id,
            "filename": s.filename,
            "note": s.note,
            "status": s.status,
            "error_message": s.error_message,
            "public_raw_score": s.public_raw_score,
            "private_raw_score": s.private_raw_score if private_unlocked else None,
            "is_selected": s.is_selected,
            "created_at": s.created_at.isoformat(),
        }
        for s in subs
    ]


@router.patch("/submissions/{sub_id}/select")
async def toggle_select_submission(
    sub_id: int,
    body: SelectToggleRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    res = await db.execute(
        select(AISubmission).options(selectinload(AISubmission.problem)).where(AISubmission.id == sub_id)
    )
    sub = res.scalar_one_or_none()
    if not sub or sub.user_id != user.id:
        raise HTTPException(status_code=404, detail="Submission not found")
    if sub.status != "SCORED":
        raise HTTPException(status_code=400, detail="Only scored submissions can be selected")

    prob = sub.problem
    if body.is_selected:
        cnt_res = await db.execute(
            select(func.count(AISubmission.id)).where(
                AISubmission.problem_id == prob.id,
                AISubmission.user_id == user.id,
                AISubmission.is_selected == True,
                AISubmission.id != sub.id,
            )
        )
        selected_count = cnt_res.scalar() or 0
        if selected_count >= prob.max_selected:
            raise HTTPException(
                status_code=400,
                detail=f"You can select at most {prob.max_selected} submissions for Private LB",
            )

    sub.is_selected = body.is_selected
    await db.commit()
    await invalidate_ai_leaderboard_cache(prob.id)
    return {"id": sub.id, "is_selected": sub.is_selected}


@router.get("/problems/{slug}/leaderboard")
async def get_ai_leaderboard(
    slug: str,
    view: str = "PUBLIC",
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(AIProblem).where(AIProblem.slug == slug))
    prob = res.scalar_one_or_none()
    if not prob:
        raise HTTPException(status_code=404, detail="AI Problem not found")
    return await compute_ai_leaderboard(db, prob, view=view.upper())
