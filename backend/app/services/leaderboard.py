from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import AIProblem, AISubmission, CPProblem, CPSubmission, Contest
from app.services.queue import cache_delete, cache_get_json, cache_set_json


def _is_better(new_val: float, old_val: float, direction: str) -> bool:
    return new_val > old_val if direction == "MAX" else new_val < old_val


def normalize_scores(
    raw_values: list[float],
    direction: str,
    norm_method: str,
    baseline_score: float,
    max_norm_score: float = 100.0,
) -> list[float]:
    if not raw_values:
        return []
    if norm_method == "NONE":
        return [round(v, 6) for v in raw_values]

    best_val = max(raw_values) if direction == "MAX" else min(raw_values)
    worst_val = min(raw_values) if direction == "MAX" else max(raw_values)

    result: list[float] = []
    for v in raw_values:
        if norm_method == "MIN_MAX":
            denom = best_val - worst_val
            if abs(denom) < 1e-12:
                norm = max_norm_score
            else:
                ratio = (v - worst_val) / denom
                norm = max(0.0, min(1.0, ratio)) * max_norm_score
        elif norm_method == "BASELINE_TO_BEST":
            denom = best_val - baseline_score
            if abs(denom) < 1e-12:
                norm = max_norm_score if abs(v - best_val) < 1e-12 else 0.0
            else:
                ratio = (v - baseline_score) / denom
                norm = max(0.0, min(1.0, ratio)) * max_norm_score
        else:
            norm = v
        result.append(round(norm, 4))
    return result


async def invalidate_ai_leaderboard_cache(problem_id: int) -> None:
    await cache_delete(f"lb:ai:{problem_id}:PUBLIC")
    await cache_delete(f"lb:ai:{problem_id}:PRIVATE")


async def compute_ai_leaderboard(
    db: AsyncSession,
    problem: AIProblem,
    view: Optional[str] = None,
) -> dict:
    """
    Compute Public or Private leaderboard with dynamic score normalization and shake-up delta.
    Private scores are NEVER returned unless the contest phase is PRIVATE_REVEALED.
    """
    phase = "PUBLIC"
    if problem.contest_id:
        c_res = await db.execute(select(Contest).where(Contest.id == problem.contest_id))
        contest = c_res.scalar_one_or_none()
        if contest:
            phase = contest.phase

    private_unlocked = phase == "PRIVATE_REVEALED"
    effective_view = "PRIVATE" if (view == "PRIVATE" and private_unlocked) else "PUBLIC"

    cache_key = f"lb:ai:{problem.id}:{effective_view}"
    cached = await cache_get_json(cache_key)
    if cached is not None:
        return cached

    res = await db.execute(
        select(AISubmission)
        .options(selectinload(AISubmission.user))
        .where(
            AISubmission.problem_id == problem.id,
            AISubmission.status == "SCORED",
            AISubmission.public_raw_score.isnot(None),
        )
        .order_by(AISubmission.created_at.asc())
    )
    subs = res.scalars().all()

    # Group scored submissions by user
    by_user: dict[int, list[AISubmission]] = {}
    for s in subs:
        by_user.setdefault(s.user_id, []).append(s)

    # 1. Compute Public rankings first (needed for both Public view and Shake-up delta)
    public_entries = []
    for uid, usubs in by_user.items():
        best_sub = usubs[0]
        for s in usubs[1:]:
            if _is_better(s.public_raw_score, best_sub.public_raw_score, problem.direction):
                best_sub = s
        public_entries.append({
            "user_id": uid,
            "username": best_sub.user.username if best_sub.user else f"user_{uid}",
            "submission_id": best_sub.id,
            "raw_score": best_sub.public_raw_score,
            "submissions_count": len(usubs),
            "last_submitted_at": usubs[-1].created_at.isoformat(),
        })

    public_entries.sort(
        key=lambda x: x["raw_score"],
        reverse=(problem.direction == "MAX"),
    )
    pub_norms = normalize_scores(
        [e["raw_score"] for e in public_entries],
        problem.direction,
        problem.norm_method,
        problem.baseline_score,
        problem.max_norm_score,
    )
    public_rank_map: dict[int, int] = {}
    for idx, entry in enumerate(public_entries):
        entry["rank"] = idx + 1
        entry["normalized_score"] = pub_norms[idx]
        entry["shakeup"] = 0
        public_rank_map[entry["user_id"]] = idx + 1

    if effective_view == "PUBLIC":
        payload = {
            "problem_slug": problem.slug,
            "view": "PUBLIC",
            "phase": phase,
            "private_unlocked": private_unlocked,
            "metric": problem.metric,
            "direction": problem.direction,
            "norm_method": problem.norm_method,
            "baseline_score": problem.baseline_score,
            "best_raw_score": public_entries[0]["raw_score"] if public_entries else None,
            "entries": public_entries,
        }
        await cache_set_json(cache_key, payload, ttl_seconds=30)
        return payload

    # 2. Private view (only when PRIVATE_REVEALED)
    private_entries = []
    for uid, usubs in by_user.items():
        # Prefer user-selected submissions; fallback to top max_selected by public_raw_score
        selected = [s for s in usubs if s.is_selected and s.private_raw_score is not None]
        if not selected:
            ranked_pub = sorted(
                [s for s in usubs if s.private_raw_score is not None],
                key=lambda s: s.public_raw_score,
                reverse=(problem.direction == "MAX"),
            )
            selected = ranked_pub[: max(1, problem.max_selected)]
        if not selected:
            continue

        best_priv = selected[0]
        for s in selected[1:]:
            if _is_better(s.private_raw_score, best_priv.private_raw_score, problem.direction):
                best_priv = s

        private_entries.append({
            "user_id": uid,
            "username": best_priv.user.username if best_priv.user else f"user_{uid}",
            "submission_id": best_priv.id,
            "raw_score": best_priv.private_raw_score,
            "public_raw_score": best_priv.public_raw_score,
            "submissions_count": len(usubs),
            "last_submitted_at": usubs[-1].created_at.isoformat(),
        })

    private_entries.sort(
        key=lambda x: x["raw_score"],
        reverse=(problem.direction == "MAX"),
    )
    priv_norms = normalize_scores(
        [e["raw_score"] for e in private_entries],
        problem.direction,
        problem.norm_method,
        problem.baseline_score,
        problem.max_norm_score,
    )
    for idx, entry in enumerate(private_entries):
        priv_rank = idx + 1
        pub_rank = public_rank_map.get(entry["user_id"], priv_rank)
        entry["rank"] = priv_rank
        entry["normalized_score"] = priv_norms[idx]
        entry["shakeup"] = pub_rank - priv_rank  # positive = climbed up!

    payload = {
        "problem_slug": problem.slug,
        "view": "PRIVATE",
        "phase": phase,
        "private_unlocked": True,
        "metric": problem.metric,
        "direction": problem.direction,
        "norm_method": problem.norm_method,
        "baseline_score": problem.baseline_score,
        "best_raw_score": private_entries[0]["raw_score"] if private_entries else None,
        "entries": private_entries,
    }
    await cache_set_json(cache_key, payload, ttl_seconds=60)
    return payload


async def compute_cp_leaderboard(db: AsyncSession, contest_id: Optional[int] = None) -> dict:
    """Compute aggregate CP leaderboard (sum of best scores per problem)."""
    q = (
        select(CPSubmission)
        .options(selectinload(CPSubmission.user), selectinload(CPSubmission.problem))
        .where(CPSubmission.status == "DONE")
    )
    if contest_id is not None:
        q = q.join(CPProblem).where(CPProblem.contest_id == contest_id)

    res = await db.execute(q)
    subs = res.scalars().all()

    user_scores: dict[int, dict[int, float]] = {}
    user_names: dict[int, str] = {}
    user_ac_count: dict[int, set[int]] = {}

    for s in subs:
        uid = s.user_id
        user_names[uid] = s.user.username if s.user else f"user_{uid}"
        p_scores = user_scores.setdefault(uid, {})
        if s.score > p_scores.get(s.problem_id, -1.0):
            p_scores[s.problem_id] = s.score
        if s.verdict == "AC":
            user_ac_count.setdefault(uid, set()).add(s.problem_id)

    entries = []
    for uid, p_scores in user_scores.items():
        entries.append({
            "user_id": uid,
            "username": user_names[uid],
            "total_score": round(sum(p_scores.values()), 2),
            "solved_count": len(user_ac_count.get(uid, set())),
            "problems": p_scores,
        })

    entries.sort(key=lambda x: (-x["total_score"], -x["solved_count"]))
    for idx, e in enumerate(entries):
        e["rank"] = idx + 1

    return {"entries": entries}
