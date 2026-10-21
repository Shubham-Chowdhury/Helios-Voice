"""Unit and Security Tests for User Profiles and Consent APIs."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_get_profile_success(async_client: AsyncClient):
    response = await async_client.get("/api/v1/profiles/user-synth-001")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["id"] == "user-synth-001"
    assert "Rajesh Kumar" in payload["data"]["displayName"]
    assert payload["data"]["demographics"]["state"] == "Madhya Pradesh"
    assert payload["data"]["notificationPreferences"]["enableInApp"] is True


@pytest.mark.asyncio
async def test_get_profile_not_found(async_client: AsyncClient):
    response = await async_client.get("/api/v1/profiles/non-existent-user-999")
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "PROFILE_NOT_FOUND"


@pytest.mark.asyncio
async def test_update_profile(async_client: AsyncClient):
    updates = {
        "displayName": "Rajesh Kumar Updated",
        "demographics": {"district": "Bhopal"},
    }
    response = await async_client.patch("/api/v1/profiles/user-synth-001", json=updates)
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["displayName"] == "Rajesh Kumar Updated"
    assert payload["data"]["demographics"]["district"] == "Bhopal"


@pytest.mark.asyncio
async def test_record_consent(async_client: AsyncClient):
    consent = {
        "hasConsentedToEligibilityMatching": True,
        "hasConsentedToDocumentAnalysis": True,
        "hasConsentedToAnonymousAnalytics": True,
        "allowDataRetentionForContinuousMatching": True,
        "consentTimestamp": "2026-03-01T10:00:00Z",
        "consentVersion": "1.3.0",
    }
    response = await async_client.post("/api/v1/profiles/user-synth-001/consent", json=consent)
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"] is True


@pytest.mark.asyncio
async def test_idor_cross_user_access_forbidden(async_client: AsyncClient):
    """Negative test: A user cannot read another citizen's profile."""
    headers = {"X-User-ID": "user-synth-002"}
    response = await async_client.get("/api/v1/profiles/user-synth-001", headers=headers)
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_idor_cross_user_update_forbidden(async_client: AsyncClient):
    """Negative test: A user cannot modify another citizen's profile."""
    headers = {"Authorization": "Bearer token-user-synth-002"}
    response = await async_client.patch(
        "/api/v1/profiles/user-synth-001",
        json={"displayName": "Hacked Name"},
        headers=headers,
    )
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"
