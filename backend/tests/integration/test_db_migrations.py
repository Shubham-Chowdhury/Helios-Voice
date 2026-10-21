"""Integration tests for database models, migrations, and seed data."""

import pytest
from sqlalchemy import select

from app.db.session import AsyncSessionLocal
from app.models.document import DocumentVaultRecord
from app.models.scheme import SchemeRecord
from app.models.signals import SignalNotificationRecord
from app.models.track import ApplicationRecord
from app.models.trust_scan import TrustScanReportRecord
from app.models.user import UserProfileRecord, UserRecord


@pytest.mark.asyncio
async def test_seeded_data_query():
    """Verify that seeded data is readable from database through SQLAlchemy ORM."""
    async with AsyncSessionLocal() as session:
        # Check schemes
        stmt = select(SchemeRecord)
        result = await session.execute(stmt)
        schemes = result.scalars().all()
        assert len(schemes) >= 9, f"Expected at least 9 schemes, got {len(schemes)}"

        # Check PM-Kisan scheme
        pm_kisan = await session.get(SchemeRecord, "scheme-pm-kisan-001")
        assert pm_kisan is not None
        assert "PM-KISAN" in pm_kisan.title
        assert pm_kisan.category == "agriculture"

        # Check profiles
        profile = await session.get(UserProfileRecord, "user-synth-001")
        assert profile is not None
        assert "Rajesh Kumar" in profile.display_name
        assert profile.demographics["state"] == "Madhya Pradesh"

        # Check documents
        docs = (await session.execute(select(DocumentVaultRecord))).scalars().all()
        assert len(docs) >= 3

        # Check signals
        signals = (await session.execute(select(SignalNotificationRecord))).scalars().all()
        assert len(signals) >= 4

        # Check applications
        apps = (await session.execute(select(ApplicationRecord))).scalars().all()
        assert len(apps) >= 2

        # Check trust scan reports
        reports = (await session.execute(select(TrustScanReportRecord))).scalars().all()
        assert len(reports) >= 4


@pytest.mark.asyncio
async def test_user_profile_cascade():
    """Verify user profile relationship and constraints."""
    async with AsyncSessionLocal() as session:
        user = await session.get(UserRecord, "user-synth-001")
        assert user is not None
        assert user.profile is not None
        assert user.profile.display_name.startswith("Rajesh")
