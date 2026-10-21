"""Unit and IDOR Security Tests for Track Application Guidance APIs."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_list_applications_success(async_client: AsyncClient):
    response = await async_client.get(
        "/api/v1/track/applications?user_id=user-synth-001",
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert isinstance(payload["data"], list)
    assert len(payload["data"]) >= 1
    app = payload["data"][0]
    assert app["userId"] == "user-synth-001"
    assert "schemeTitle" in app
    assert "currentStatus" in app
    assert "timeline" in app
    assert "confirmationCheckpoints" in app


@pytest.mark.asyncio
async def test_list_applications_idor_forbidden(async_client: AsyncClient):
    response = await async_client.get(
        "/api/v1/track/applications?user_id=user-synth-001",
        headers={"X-User-Id": "user-synth-002"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_get_application_by_id_success(async_client: AsyncClient):
    response = await async_client.get(
        "/api/v1/track/applications/app-synth-001",
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["id"] == "app-synth-001"
    assert "PM-KISAN" in payload["data"]["schemeTitle"]


@pytest.mark.asyncio
async def test_get_application_by_id_not_found(async_client: AsyncClient):
    response = await async_client.get(
        "/api/v1/track/applications/non-existent-app-999",
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "APPLICATION_NOT_FOUND"


@pytest.mark.asyncio
async def test_get_application_idor_forbidden(async_client: AsyncClient):
    response = await async_client.get(
        "/api/v1/track/applications/app-synth-001",
        headers={"X-User-Id": "user-synth-002"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_confirm_checkpoint_success(async_client: AsyncClient):
    response = await async_client.post(
        "/api/v1/track/applications/app-synth-001/checkpoints",
        json={"checkpoint": "hasUserConfirmedApproval"},
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    checkpoints = payload["data"]["confirmationCheckpoints"]
    assert checkpoints.get("hasUserConfirmedApproval") is True
    assert checkpoints.get("approvalConfirmedAt") is not None


@pytest.mark.asyncio
async def test_confirm_checkpoint_not_found(async_client: AsyncClient):
    response = await async_client.post(
        "/api/v1/track/applications/non-existent-app-999/checkpoints",
        json={"checkpoint": "hasUserConfirmedApproval"},
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "APPLICATION_NOT_FOUND"


@pytest.mark.asyncio
async def test_confirm_checkpoint_idor_forbidden(async_client: AsyncClient):
    response = await async_client.post(
        "/api/v1/track/applications/app-synth-001/checkpoints",
        json={"checkpoint": "hasUserConfirmedApproval"},
        headers={"X-User-Id": "user-synth-002"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_confirm_checkpoint_invalid_key(async_client: AsyncClient):
    response = await async_client.post(
        "/api/v1/track/applications/app-synth-001/checkpoints",
        json={"checkpoint": "invalidCheckpointName"},
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 422
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "VALIDATION_ERROR"
