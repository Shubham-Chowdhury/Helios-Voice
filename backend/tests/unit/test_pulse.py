"""Unit and Ingestion Deduplication Tests for Pulse Monitoring APIs."""

import pytest
from httpx import AsyncClient

from app.db.session import AsyncSessionLocal
from app.services.pulse_service import ingest_pulse_update


@pytest.mark.asyncio
async def test_list_all_pulse_updates(async_client: AsyncClient):
    response = await async_client.get("/api/v1/pulse/updates")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert isinstance(payload["data"], list)
    assert len(payload["data"]) >= 3
    for update in payload["data"]:
        assert "schemeId" in update
        assert "headline" in update
        assert "changeType" in update
        assert "effectiveDate" in update


@pytest.mark.asyncio
async def test_list_pulse_updates_filtered_by_scheme(async_client: AsyncClient):
    response = await async_client.get("/api/v1/pulse/updates?scheme_id=scheme-pm-kisan-001")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert len(payload["data"]) >= 1
    for update in payload["data"]:
        assert update["schemeId"] == "scheme-pm-kisan-001"


@pytest.mark.asyncio
async def test_get_pulse_update_by_id(async_client: AsyncClient):
    response = await async_client.get("/api/v1/pulse/updates/pulse-001")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["id"] == "pulse-001"
    assert "PM-KISAN" in payload["data"]["schemeTitle"]


@pytest.mark.asyncio
async def test_get_pulse_update_not_found(async_client: AsyncClient):
    response = await async_client.get("/api/v1/pulse/updates/non-existent-pulse-999")
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "PULSE_UPDATE_NOT_FOUND"


@pytest.mark.asyncio
async def test_ingest_pulse_deduplication():
    """Verify that recurring ingestion deduplicates updates without creating duplicate records."""
    import uuid

    unique_headline = f"Special Sehore District Drive {uuid.uuid4()}"
    update_data = {
        "schemeId": "scheme-pm-kisan-001",
        "schemeTitle": "PM-KISAN",
        "changeType": "administrative_notice",
        "headline": unique_headline,
        "changeSummary": "Special verification camps extended through the end of the month.",
        "sourceTimestamp": "2026-03-01T10:00:00Z",
        "officialSourceUrl": "https://pmkisan.gov.in",
        "effectiveDate": "2026-03-01T00:00:00Z",
    }

    async with AsyncSessionLocal() as session:
        try:
            # First ingestion -> created
            record1, created1 = await ingest_pulse_update(session, update_data)
            assert created1 is True

            # Second ingestion of identical headline -> deduplicated
            record2, created2 = await ingest_pulse_update(session, update_data)
            assert created2 is False
            assert record2.id == record1.id
        finally:
            await session.rollback()
