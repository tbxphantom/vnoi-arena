from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "VNOI Arena"
    ENVIRONMENT: str = "production"
    CORS_ORIGINS: str = "http://localhost:3000,https://arena.lmslab.site"

    # Database (Neon PostgreSQL)
    DATABASE_URL: str = "postgresql+asyncpg://user:pass@localhost:5432/vnoi"

    # Redis (Upstash)
    REDIS_URL: str = ""

    # Upstash QStash
    QSTASH_URL: str = "https://qstash-eu-central-1.upstash.io"
    QSTASH_TOKEN: str = ""
    QSTASH_CURRENT_SIGNING_KEY: str = ""
    QSTASH_NEXT_SIGNING_KEY: str = ""
    USE_QSTASH: bool = True

    # Cloudflare R2 (S3-compatible)
    S3_ENDPOINT: str = ""
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_BUCKET: str = "vnoi"

    # Security
    JWT_SECRET: str = "change-me-in-production-jwt-secret-key-2026"
    JWT_EXPIRE_HOURS: int = 168
    INTERNAL_API_SECRET: str = "change-me-internal-worker-secret-2026"

    # Service URLs
    BACKEND_PUBLIC_URL: str = "http://localhost:8000"
    AI_WORKER_URL: str = "http://localhost:8001"
    CP_WORKER_URL: str = "http://localhost:8002"

    # Default Admin Seed
    ADMIN_USERNAME: str = "admin"
    ADMIN_PASSWORD: str = "Admin@2026!"
    ADMIN_EMAIL: str = "admin@lmslab.site"


settings = Settings()
