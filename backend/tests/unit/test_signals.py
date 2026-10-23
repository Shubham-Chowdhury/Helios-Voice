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


@pytest.mark.asyncio
async def test_in_app_only_notification_semantics(async_client: AsyncClient):
    """Verify in_app_only notifications preserve deliveryStatus on retrieval and transition read state separately."""
    import uuid
    from datetime import UTC, datetime
    from app.db.session import AsyncSessionLocal
    from app.models.signals import SignalNotificationRecord
    from sqlalchemy import delete

    test_user = "user-synth-001"
    notif_id = f"sig-sem-{uuid.uuid4().hex[:8]}"
    now = datetime.now(UTC)

    async with AsyncSessionLocal() as session:
        notif = SignalNotificationRecord(
            id=notif_id,
            user_id=test_user,
            category="scheme_alert",
            priority="high",
            title="Assam Pragyan Bharati Scheme Update",
            message="Scooter distribution schedule updated for 2026.",
            related_scheme_id="scheme-assam-pragyan-001",
            is_read=False,
            read_at=None,
            delivery_status="in_app_only",
            delivered_at=None,
            created_at=now,
            updated_at=now,
            is_synthetic_notification=True,
        )
        session.add(notif)
        await session.commit()

    try:
        # 1. Retrieval must NOT mutate delivery_status to 'delivered' or set delivered_at
        res1 = await async_client.get(
            f"/api/v1/signals?user_id={test_user}",
            headers={"X-User-Id": test_user},
        )
        assert res1.status_code == 200
        items = res1.json()["data"]
        matching = [item for item in items if item["id"] == notif_id]
        assert len(matching) == 1
        retrieved = matching[0]

        assert retrieved["deliveryStatus"] == "in_app_only", "Fetching must preserve in_app_only deliveryStatus"
        assert retrieved["isRead"] is False, "Fetching must not imply read acknowledgement"
        assert retrieved["readAt"] is None, "readAt must remain None prior to explicit acknowledgement"
        assert retrieved["deliveredAt"] is None, "deliveredAt must remain None without external delivery evidence"

        # 2. Explicit mark-as-read transitions isRead and readAt while preserving in_app_only status
        res2 = await async_client.patch(
            f"/api/v1/signals/{notif_id}/read",
            headers={"X-User-Id": test_user},
        )
        assert res2.status_code == 200
        ack_data = res2.json()["data"]
        assert ack_data["isRead"] is True
        assert ack_data["readAt"] is not None
        assert ack_data["deliveryStatus"] == "in_app_only"

        # 3. Subsequent retrieval confirms read state persistence
        res3 = await async_client.get(
            f"/api/v1/signals?user_id={test_user}",
            headers={"X-User-Id": test_user},
        )
        assert res3.status_code == 200
        ack_items = [item for item in res3.json()["data"] if item["id"] == notif_id]
        assert len(ack_items) == 1
        assert ack_items[0]["isRead"] is True
        assert ack_items[0]["readAt"] is not None
        assert ack_items[0]["deliveryStatus"] == "in_app_only"
    finally:
        async with AsyncSessionLocal() as session:
            await session.execute(delete(SignalNotificationRecord).where(SignalNotificationRecord.id == notif_id))
            await session.commit()


@pytest.mark.asyncio
async def test_notification_creation_service_semantics(async_client: AsyncClient):
    """Verify create_signal_notification defaults to in_app_only with no false delivery."""
    import uuid
    from app.db.session import AsyncSessionLocal
    from app.services.signals_service import create_signal_notification
    from app.models.signals import SignalNotificationRecord
    from sqlalchemy import delete

    user_id = "user-synth-001"
    async with AsyncSessionLocal() as session:
        notif = await create_signal_notification(
            session=session,
            user_id=user_id,
            category="scheme_alert",
            title="Service Notification Semantics Test",
            message="Ensuring in_app_only default.",
            is_synthetic=True,
        )
        notif_id = notif.id
        await session.commit()

    try:
        # Retrieve via API
        res = await async_client.get(
            f"/api/v1/signals?user_id={user_id}",
            headers={"X-User-Id": user_id},
        )
        assert res.status_code == 200
        items = res.json()["data"]
        matching = [item for item in items if item["id"] == notif_id]
        assert len(matching) == 1
        record = matching[0]
        assert record["deliveryStatus"] == "in_app_only"
        assert record["isRead"] is False
        assert record["readAt"] is None
        assert record["deliveredAt"] is None

        # Read-state transition: single mark as read
        ack_res = await async_client.patch(
            f"/api/v1/signals/{notif_id}/read",
            headers={"X-User-Id": user_id},
        )
        assert ack_res.status_code == 200
        ack_data = ack_res.json()["data"]
        assert ack_data["isRead"] is True
        assert ack_data["readAt"] is not None
        assert ack_data["deliveryStatus"] == "in_app_only"
        assert ack_data["deliveredAt"] is None
    finally:
        async with AsyncSessionLocal() as session:
            await session.execute(delete(SignalNotificationRecord).where(SignalNotificationRecord.id == notif_id))
            await session.commit()


@pytest.mark.asyncio
async def test_scheme_update_notification_targeting_isolation_and_untracking(async_client: AsyncClient):
    """Verify published scheme changes notify ONLY currently tracking citizens, honoring recipient isolation and untracking."""
    import uuid
    from app.db.session import AsyncSessionLocal
    from app.models.signals import SignalNotificationRecord
    from app.models.track import ApplicationRecord
    from app.models.scheme import SchemeRecord
    from app.api.v1.endpoints.admin_knowledge import emit_scheme_publication_notifications
    from sqlalchemy import delete

    user_tracking = "user-synth-001"
    user_untracked = "user-synth-002"
    user_neutral = "user-synth-003"
    target_scheme_id = "pm-kisan"

    # Ensure clean slate for our test applications
    async with AsyncSessionLocal() as session:
        await session.execute(
            delete(ApplicationRecord).where(
                ApplicationRecord.scheme_id == target_scheme_id,
                ApplicationRecord.user_id.in_([user_tracking, user_untracked, user_neutral]),
            )
        )
        await session.commit()

    # 1. user_tracking registers for target_scheme_id
    res_track1 = await async_client.post(
        "/api/v1/track/applications",
        json={"userId": user_tracking, "schemeId": target_scheme_id, "status": "demo_registered"},
        headers={"X-User-Id": user_tracking},
    )
    assert res_track1.status_code == 200
    app_id_1 = res_track1.json()["data"]["id"]

    # 2. user_untracked registers, then untracks
    res_track2 = await async_client.post(
        "/api/v1/track/applications",
        json={"userId": user_untracked, "schemeId": target_scheme_id, "status": "demo_registered"},
        headers={"X-User-Id": user_untracked},
    )
    assert res_track2.status_code == 200
    app_id_2 = res_track2.json()["data"]["id"]

    res_untrack = await async_client.delete(
        f"/api/v1/track/applications/{app_id_2}",
        headers={"X-User-Id": user_untracked},
    )
    assert res_untrack.status_code == 200

    # 3. Trigger scheme update notification
    change_text = f"Annual installment revision 2026 test {uuid.uuid4().hex[:6]}"
    async with AsyncSessionLocal() as session:
        scheme = await session.get(SchemeRecord, target_scheme_id)
        assert scheme is not None
        notified_count = await emit_scheme_publication_notifications(
            db=session,
            record=scheme,
            change_summary=change_text,
        )
        await session.commit()
        assert notified_count >= 1

    try:
        # 4. user_tracking MUST have received the notification
        res_user1 = await async_client.get(
            f"/api/v1/signals?user_id={user_tracking}",
            headers={"X-User-Id": user_tracking},
        )
        assert res_user1.status_code == 200
        user1_notifs = [n for n in res_user1.json()["data"] if target_scheme_id in (n.get("relatedSchemeId") or "")]
        assert len(user1_notifs) >= 1
        notif_item = user1_notifs[0]
        assert notif_item["deliveryStatus"] == "in_app_only"
        assert notif_item["isRead"] is False
        assert notif_item["deliveredAt"] is None

        # 5. user_untracked MUST NOT have received the notification (untracking honored)
        res_user2 = await async_client.get(
            f"/api/v1/signals?user_id={user_untracked}",
            headers={"X-User-Id": user_untracked},
        )
        assert res_user2.status_code == 200
        user2_notifs = [n for n in res_user2.json()["data"] if change_text in n.get("message", "")]
        assert len(user2_notifs) == 0, "Untracked citizen must NOT receive update notification"

        # 6. user_neutral (never tracked) MUST NOT receive notification (recipient isolation)
        res_user3 = await async_client.get(
            f"/api/v1/signals?user_id={user_neutral}",
            headers={"X-User-Id": user_neutral},
        )
        assert res_user3.status_code == 200
        user3_notifs = [n for n in res_user3.json()["data"] if change_text in n.get("message", "")]
        assert len(user3_notifs) == 0, "Non-tracking citizen must NOT receive update notification"

        # 7. Deduplication: publishing identical update again creates 0 new notifications
        async with AsyncSessionLocal() as session:
            scheme = await session.get(SchemeRecord, target_scheme_id)
            dup_count = await emit_scheme_publication_notifications(
                db=session,
                record=scheme,
                change_summary=change_text,
            )
            await session.commit()
            assert dup_count == 0, "Identical change event must be deduplicated"

    finally:
        # Cleanup
        await async_client.delete(
            f"/api/v1/track/applications/{app_id_1}",
            headers={"X-User-Id": user_tracking},
        )
        async with AsyncSessionLocal() as session:
            await session.execute(
                delete(SignalNotificationRecord).where(
                    SignalNotificationRecord.message.like(f"%{change_text}%")
                )
            )
            await session.commit()
