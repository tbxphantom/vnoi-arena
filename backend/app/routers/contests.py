from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_admin
from app.database import get_db
from app.models import AIProblem, Contest, User
from app.services.leaderboard import invalidate_ai_leaderboard_cache

router = APIRouter(prefix="/api/contests", tags=["contests"])


class ContestCreate(BaseModel):
    slug: str
    title: str
    description_md: str = ""
    contest_type: str = "MIXED"  # CP | AI | MIXED
    phase: str = "PUBLIC"  # UPCOMING | PUBLIC | FROZEN | PRIVATE_REVEALED


class ContestPhaseUpdate(BaseModel):
    phase: str  # UPCOMING | PUBLIC | FROZEN | PRIVATE_REVEALED


@router.get("")
async def list_contests(db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Contest).order_by(Contest.created_at.desc()))
    contests = res.scalars().all()
    return [
        {
            "id": c.id,
            "slug": c.slug,
            "title": c.title,
            "description_md": c.description_md,
            "contest_type": c.contest_type,
            "phase": c.phase,
            "start_time": c.start_time.isoformat() if c.start_time else None,
            "end_time": c.end_time.isoformat() if c.end_time else None,
        }
        for c in contests
    ]


@router.post("")
async def create_contest(
    body: ContestCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    existing = await db.execute(select(Contest).where(Contest.slug == body.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Contest slug already exists")
    c = Contest(
        slug=body.slug.strip(),
        title=body.title.strip(),
        description_md=body.description_md,
        contest_type=body.contest_type.upper(),
        phase=body.phase.upper(),
    )
    db.add(c)
    await db.commit()
    await db.refresh(c)
    return {"id": c.id, "slug": c.slug, "title": c.title, "phase": c.phase}


@router.patch("/{slug}/phase")
async def update_contest_phase(
    slug: str,
    body: ContestPhaseUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    valid_phases = {"UPCOMING", "PUBLIC", "FROZEN", "PRIVATE_REVEALED"}
    new_phase = body.phase.upper()
    if new_phase not in valid_phases:
        raise HTTPException(status_code=400, detail=f"Phase must be one of {valid_phases}")

    res = await db.execute(select(Contest).where(Contest.slug == slug))
    contest = res.scalar_one_or_none()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")

    contest.phase = new_phase
    await db.commit()

    # Invalidate AI leaderboard cache for all AI problems in this contest
    ai_res = await db.execute(select(AIProblem).where(AIProblem.contest_id == contest.id))
    for p in ai_res.scalars().all():
        await invalidate_ai_leaderboard_cache(p.id)

    return {"slug": contest.slug, "phase": contest.phase}
