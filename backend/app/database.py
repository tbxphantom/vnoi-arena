import ssl
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase
from app.config import settings


def _normalize_async_db_url(raw_url: str) -> tuple[str, dict]:
    """Convert postgresql:// URL (including Neon params) to asyncpg-compatible URL."""
    url = raw_url.strip()
    if url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+asyncpg://", 1)

    parsed = urlparse(url)
    qs = parse_qs(parsed.query)
    needs_ssl = qs.get("sslmode", [""])[0] in ("require", "verify-ca", "verify-full")

    # asyncpg does not accept sslmode or channel_binding in query string
    qs.pop("sslmode", None)
    qs.pop("channel_binding", None)
    clean_query = urlencode(qs, doseq=True)
    clean_url = urlunparse(parsed._replace(query=clean_query))

    connect_args: dict = {}
    if needs_ssl:
        ctx = ssl.create_default_context()
        connect_args["ssl"] = ctx

    return clean_url, connect_args


db_url, connect_args = _normalize_async_db_url(settings.DATABASE_URL)

engine = create_async_engine(
    db_url,
    connect_args=connect_args,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
