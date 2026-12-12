import json
import logging
from typing import Any, Optional
from urllib.parse import quote

import httpx
import redis.asyncio as aioredis

from app.config import settings

logger = logging.getLogger(__name__)

_redis_client: Optional[aioredis.Redis] = None


def get_redis() -> Optional[aioredis.Redis]:
    global _redis_client
    if not settings.REDIS_URL:
        return None
    if _redis_client is None:
        url = settings.REDIS_URL.strip()
        if url.startswith("redis://") and "upstash.io" in url:
            url = url.replace("redis://", "rediss://", 1)
        _redis_client = aioredis.from_url(url, decode_responses=True, socket_timeout=5)
    return _redis_client


async def cache_get_json(key: str) -> Optional[Any]:
    r = get_redis()
    if not r:
        return None
    try:
        raw = await r.get(key)
        return json.loads(raw) if raw else None
    except Exception as e:
        logger.warning("Redis GET failed (%s): %s", key, e)
        return None


async def cache_set_json(key: str, value: Any, ttl_seconds: int = 60) -> None:
    r = get_redis()
    if not r:
        return
    try:
        await r.set(key, json.dumps(value), ex=ttl_seconds)
    except Exception as e:
        logger.warning("Redis SET failed (%s): %s", key, e)


async def cache_delete(key: str) -> None:
    r = get_redis()
    if not r:
        return
    try:
        await r.delete(key)
    except Exception as e:
        logger.warning("Redis DEL failed (%s): %s", key, e)


async def dispatch_worker_job(target_url: str, payload: dict) -> dict:
    """
    Dispatch a job to a worker via Upstash QStash (reliable retry for Render cold starts),
    or fall back to direct async HTTP call in local dev.
    """
    headers = {
        "Content-Type": "application/json",
        "X-Internal-Secret": settings.INTERNAL_API_SECRET,
    }

    use_qstash = (
        settings.USE_QSTASH
        and bool(settings.QSTASH_TOKEN)
        and not target_url.startswith("http://localhost")
        and not target_url.startswith("http://127.0.0.1")
        and not target_url.startswith("http://ai-worker")
        and not target_url.startswith("http://cp-worker")
    )

    if use_qstash:
        publish_url = f"{settings.QSTASH_URL.rstrip('/')}/v2/publish/{quote(target_url, safe=':/')}"
        qstash_headers = {
            "Authorization": f"Bearer {settings.QSTASH_TOKEN}",
            "Content-Type": "application/json",
            "Upstash-Retries": "3",
            "Upstash-Forward-X-Internal-Secret": settings.INTERNAL_API_SECRET,
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(publish_url, json=payload, headers=qstash_headers)
            if resp.status_code >= 400:
                logger.error("QStash publish failed (%s): %s", resp.status_code, resp.text)
                raise RuntimeError(f"QStash error: {resp.text}")
            return {"mode": "qstash", "response": resp.json()}

    # Direct HTTP dispatch (local dev or QStash disabled)
    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(target_url, json=payload, headers=headers)
        if resp.status_code >= 400:
            logger.error("Direct worker call failed (%s): %s", resp.status_code, resp.text)
            raise RuntimeError(f"Worker error: {resp.text}")
        return {"mode": "direct", "response": resp.json()}
