"""Pytest configuration and test client fixtures."""

import asyncio
import sys
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select

# Add backend directory to sys.path
backend_path = Path(__file__).resolve().parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

import app.models
from app.db.base import Base
from app.db.session import AsyncSessionLocal, engine
from app.main import app
from app.models.scheme import SchemeRecord
from scripts.seed_data import main as seed_db_main


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """Ensure database schema and test seed data exist before tests run."""

    async def _init():
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        async with AsyncSessionLocal() as session:
            result = await session.execute(select(SchemeRecord).limit(1))
            if not result.scalar_one_or_none():
                await seed_db_main()

    asyncio.run(_init())


@pytest.fixture(autouse=True)
def hermetic_test_environment(monkeypatch: pytest.MonkeyPatch):
    """Ensure test suite runs hermetically offline by default without hitting external APIs."""
    from app.core.config import settings
    monkeypatch.setattr(settings, "GEMINI_API_KEY", None)
    monkeypatch.setattr(settings, "GROQ_API_KEY", None)



@pytest.fixture
async def async_client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client
