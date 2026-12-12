from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import settings
from app.database import AsyncSessionLocal, Base, engine
from app.routers import ai, auth, chat, contests, cp, internal
from app.seed import seed_initial_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Safe schema migration for Public/Private dataset columns
        await conn.execute(text("ALTER TABLE ai_problems ADD COLUMN IF NOT EXISTS train_key VARCHAR(256) NOT NULL DEFAULT ''"))
        await conn.execute(text("ALTER TABLE ai_problems ADD COLUMN IF NOT EXISTS public_test_key VARCHAR(256) NOT NULL DEFAULT ''"))
        await conn.execute(text("ALTER TABLE ai_problems ADD COLUMN IF NOT EXISTS private_test_key VARCHAR(256) NOT NULL DEFAULT ''"))
    async with AsyncSessionLocal() as db:
        await seed_initial_data(db)
    yield


app = FastAPI(title=settings.APP_NAME, version="1.0.0", lifespan=lifespan)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins if origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(contests.router)
app.include_router(cp.router)
app.include_router(ai.router)
app.include_router(chat.router)
app.include_router(internal.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "backend-core", "app": settings.APP_NAME}
