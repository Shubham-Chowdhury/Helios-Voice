"""Unit and IDOR Security Tests for Signals Notifications APIs."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_list_notifications_success(async_client: AsyncClient):
    response = await async_client.get(
        "/api/v1/signals?user_id=user-synth-001",
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert isinstance(payload["data"], list)
    assert len(payload["data"]) >= 2
    for notif in payload["data"]:
        assert notif["userId"] == "user-synth-001"
        assert "category" in notif
        assert "title" in notif
        assert "isRead" in notif
        assert "deliveryStatus" in notif


@pytest.mark.asyncio
async def test_list_notifications_unread_only(async_client: AsyncClient):
    response = await async_client.get(
        "/api/v1/signals?user_id=user-synth-001&unread_only=true",
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    for notif in payload["data"]:
        assert notif["isRead"] is False


@pytest.mark.asyncio
async def test_list_notifications_idor_forbidden(async_client: AsyncClient):
    # user-synth-002 tries to list notifications belonging to user-synth-001
    response = await async_client.get(
        "/api/v1/signals?user_id=user-synth-001",
        headers={"X-User-Id": "user-synth-002"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_mark_notification_as_read(async_client: AsyncClient):
    response = await async_client.patch(
        "/api/v1/signals/sig-001/read",
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["id"] == "sig-001"
    assert payload["data"]["isRead"] is True
    assert payload["data"]["deliveryStatus"] == "read"
    assert payload["data"]["readAt"] is not None


@pytest.mark.asyncio
async def test_mark_notification_not_found(async_client: AsyncClient):
    response = await async_client.patch(
        "/api/v1/signals/non-existent-sig-999/read",
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "NOTIFICATION_NOT_FOUND"


@pytest.mark.asyncio
async def test_mark_notification_idor_forbidden(async_client: AsyncClient):
    # user-synth-002 attempts to modify user-synth-001's notification
    response = await async_client.patch(
        "/api/v1/signals/sig-001/read",
        headers={"X-User-Id": "user-synth-002"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_mark_all_as_read(async_client: AsyncClient):
    response = await async_client.post(
        "/api/v1/signals/read-all",
        json={"user_id": "user-synth-001"},
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"] is True

    # Confirm all are read
    list_resp = await async_client.get(
        "/api/v1/signals?user_id=user-synth-001&unread_only=true",
        headers={"X-User-Id": "user-synth-001"},
    )
    assert list_resp.status_code == 200
    assert len(list_resp.json()["data"]) == 0


@pytest.mark.asyncio
async def test_mark_all_as_read_idor_forbidden(async_client: AsyncClient):
    # user-synth-002 tries to mark user-synth-001's notifications as read
    response = await async_client.post(
        "/api/v1/signals/read-all",
        json={"user_id": "user-synth-001"},
        headers={"X-User-Id": "user-synth-002"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"
