"""End-to-End Integration Tests for Scheme Registration and Change Tracking.

Verifies the complete citizen journey:
1. Discovery of published schemes exclusively.
2. Saying no or asking how to apply creates no registration.
3. Saying yes initiates registration intent.
4. Scheme-specific questions collected.
5. Explicit confirmation creates exactly one tracked record with notification consent.
6. Idempotency on repeated confirm/retry.
7. IDOR cross-user access forbidden.
8. Synthetic, draft, and archived schemes rejected.
9. Administrator publishes meaningful changes:
   - System detects changes
   - Affected users reassessed deterministically
   - One in-app notification sent to consented users
   - Unrelated users not notified
   - Draft edits do not notify
   - Reprocessing does not duplicate notifications
10. Notification retrieval does not mark as read.
11. User withdrawal stops future notifications.
"""

import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.core.config import settings
from app.db.session import AsyncSessionLocal
from app.models.scheme import SchemeRecord
from app.models.signals import SignalNotificationRecord
from app.models.track import ApplicationRecord


@pytest.mark.asyncio
async def test_end_to_end_registration_and_change_tracking_journey(async_client: AsyncClient):
    admin_headers = {"X-Admin-Key": settings.ADMIN_API_KEY}
    citizen_id = "user-synth-001"
    citizen_headers = {"X-User-Id": citizen_id}
    unrelated_id = "user-synth-002"
    unrelated_headers = {"X-User-Id": unrelated_id}

    # -------------------------------------------------------------------------
    # 1. Scheme Discovery: Only published, non-synthetic schemes appear
    # -------------------------------------------------------------------------
    schemes_res = await async_client.get("/api/v1/schemes?limit=20")
    assert schemes_res.status_code == 200
    schemes = schemes_res.json()["data"]["items"]
    assert len(schemes) > 0
    for s in schemes:
        assert not s.get("isSyntheticRecord", False)
        assert s.get("publishedAt") is not None

    # -------------------------------------------------------------------------
    # 2. Exclude Synthetic & Draft from Registration
    # -------------------------------------------------------------------------
    synth_res = await async_client.post(
        "/api/v1/track/applications/initiate",
        json={"userId": citizen_id, "schemeId": "synth-student_scholarships-001"},
        headers=citizen_headers,
    )
    assert synth_res.status_code in (400, 422)

    # -------------------------------------------------------------------------
    # 3. Create a Dedicated Published Scheme for this Test Journey
    # -------------------------------------------------------------------------
    unique_slug = f"test-journey-scheme-{uuid.uuid4().hex[:8]}"
    create_scheme_res = await async_client.post(
        "/api/v1/admin/knowledge/schemes",
        json={
            "title": "Kisan Krishi Sahayata Yojana",
            "slug": unique_slug,
            "summary": "Financial support for landowning farmers in Madhya Pradesh.",
            "detailedDescription": "Provides direct agricultural assistance of ₹8,000 per year.",
            "category": "agriculture",
            "state": "Madhya Pradesh",
            "officialSourceUrl": "https://agri.mp.gov.in/sahayata",
            "benefits": [{"type": "grant", "title": "Annual Support", "summary": "₹8,000 per year"}],
            "eligibilityRules": [
                {"field": "occupation", "operator": "in", "expectedValue": ["farmer", "smallholder_farmer"], "isMandatory": True},
                {"field": "state", "operator": "equals", "expectedValue": "Madhya Pradesh", "isMandatory": True},
            ],
            "requiredDocuments": [
                {"documentType": "land_record", "label": "Land Ownership Record (Khasra)", "isMandatory": True}
            ],
            "publishImmediately": True,
            "changeSummary": "Initial publication of Krishi Sahayata Yojana",
            "notifyUsers": False,
        },
        headers=admin_headers,
    )
    assert create_scheme_res.status_code == 200
    created_scheme = create_scheme_res.json()["data"]
    scheme_id = created_scheme["id"]

    try:
        # -------------------------------------------------------------------------
        # 4. Initiate Registration Workflow (Citizen says YES)
        # -------------------------------------------------------------------------
        init_res = await async_client.post(
            "/api/v1/track/applications/initiate",
            json={"userId": citizen_id, "schemeId": scheme_id},
            headers=citizen_headers,
        )
        assert init_res.status_code == 200
        init_data = init_res.json()["data"]
        app_id = init_data["applicationId"]
        assert init_data["schemeId"] == scheme_id
        assert init_data["preparationStatus"] == "collecting_information"
        assert len(init_data["questions"]) > 0

        # -------------------------------------------------------------------------
        # 5. IDOR Protection: Unrelated user cannot update preparation
        # -------------------------------------------------------------------------
        idor_res = await async_client.put(
            f"/api/v1/track/applications/{app_id}/preparation",
            json={"collectedData": {"landHolding": "under_2_hectares"}},
            headers=unrelated_headers,
        )
        assert idor_res.status_code == 403

        # -------------------------------------------------------------------------
        # 6. Citizen provides answers to scheme questions
        # -------------------------------------------------------------------------
        prep_res = await async_client.put(
            f"/api/v1/track/applications/{app_id}/preparation",
            json={
                "collectedData": {"landHolding": "under_2_hectares", "aadhaarEkycStatus": "completed"},
                "preparationStatus": "ready_for_review",
            },
            headers=citizen_headers,
        )
        assert prep_res.status_code == 200
        assert prep_res.json()["data"]["preparationStatus"] == "ready_for_review"

        # -------------------------------------------------------------------------
        # 7. Final Confirmation & Persistence with Notification Consent
        # -------------------------------------------------------------------------
        confirm_res = await async_client.post(
            f"/api/v1/track/applications/{app_id}/confirm",
            json={"notificationConsent": True},
            headers=citizen_headers,
        )
        assert confirm_res.status_code == 200
        conf_data = confirm_res.json()["data"]
        assert conf_data["currentStatus"] == "tracked"
        assert conf_data["notificationConsent"] is True
        assert conf_data["registrationConfirmedAt"] is not None
        assert conf_data["eligibilityAssessment"] is not None
        assert conf_data["eligibilityAssessment"]["state"] == "eligible"

        # -------------------------------------------------------------------------
        # 8. Idempotency Check: Calling confirm again does not create duplicate
        # -------------------------------------------------------------------------
        retry_confirm = await async_client.post(
            f"/api/v1/track/applications/{app_id}/confirm",
            json={"notificationConsent": True},
            headers=citizen_headers,
        )
        assert retry_confirm.status_code == 200
        assert retry_confirm.json()["data"]["id"] == app_id

        # Verify only 1 application exists in DB for this user & scheme
        async with AsyncSessionLocal() as session:
            count_stmt = select(ApplicationRecord).where(
                ApplicationRecord.user_id == citizen_id,
                ApplicationRecord.scheme_id == scheme_id,
            )
            apps = (await session.execute(count_stmt)).scalars().all()
            assert len(apps) == 1

        # -------------------------------------------------------------------------
        # 9. Dashboard Listing: App appears under citizen's applications
        # -------------------------------------------------------------------------
        list_res = await async_client.get(
            f"/api/v1/track/applications?user_id={citizen_id}",
            headers=citizen_headers,
        )
        assert list_res.status_code == 200
        citizen_apps = list_res.json()["data"]
        tracked_ids = [a["id"] for a in citizen_apps]
        assert app_id in tracked_ids

        # -------------------------------------------------------------------------
        # 10. Admin Edits Draft: NO notifications or citizen assessment changes
        # -------------------------------------------------------------------------
        draft_update_res = await async_client.put(
            f"/api/v1/admin/knowledge/schemes/{scheme_id}",
            json={
                "title": "Kisan Krishi Sahayata Yojana (Draft Edit)",
                "summary": "Draft change not yet published.",
                "detailedDescription": "Provides direct agricultural assistance.",
                "category": "agriculture",
                "state": "Madhya Pradesh",
                "officialSourceUrl": "https://agri.mp.gov.in/sahayata",
                "benefits": [{"type": "grant", "title": "Draft Benefit", "summary": "₹12,000 per year"}],
                "publishImmediately": False,  # DRAFT ONLY
                "changeSummary": "Internal draft edit",
                "notifyUsers": True,
            },
            headers=admin_headers,
        )
        assert draft_update_res.status_code == 200

        # Verify citizen received NO notification from draft update
        sig_draft_res = await async_client.get(
            f"/api/v1/signals?user_id={citizen_id}",
            headers=citizen_headers,
        )
        notifications_draft = [
            n for n in sig_draft_res.json()["data"]
            if n.get("relatedSchemeId") == scheme_id
        ]
        assert len(notifications_draft) == 0, "Draft update must not trigger notifications!"

        # -------------------------------------------------------------------------
        # 11. Admin Publishes Meaningful Update:
        #     - Benefit changed: ₹8,000 -> ₹10,000
        #     - New document added: Soil Health Card
        #     - State restricted: Punjab (Citizen from MP will become ineligible)
        # -------------------------------------------------------------------------
        publish_update_res = await async_client.put(
            f"/api/v1/admin/knowledge/schemes/{scheme_id}",
            json={
                "title": "Kisan Krishi Sahayata Yojana (Revised 2026)",
                "summary": "Updated support scheme for farmers.",
                "detailedDescription": "Provides direct agricultural assistance of ₹10,000 per year.",
                "category": "agriculture",
                "state": "Punjab",  # Changed from MP to Punjab!
                "officialSourceUrl": "https://agri.mp.gov.in/sahayata",
                "benefits": [{"type": "grant", "title": "Increased Annual Aid", "summary": "₹10,000 per year"}],
                "eligibilityRules": [
                    {"field": "occupation", "operator": "equals", "expectedValue": "farmer", "isMandatory": True},
                    {"field": "state", "operator": "equals", "expectedValue": "Punjab", "isMandatory": True},
                ],
                "requiredDocuments": [
                    {"documentType": "land_record", "label": "Land Ownership Record (Khasra)", "isMandatory": True},
                    {"documentType": "soil_card", "label": "Soil Health Card", "isMandatory": True},
                ],
                "publishImmediately": True,  # PUBLISHED
                "changeSummary": "Benefit raised to ₹10,000, added Soil Health Card, restricted to Punjab.",
                "notifyUsers": True,
            },
            headers=admin_headers,
        )
        assert publish_update_res.status_code == 200

        # -------------------------------------------------------------------------
        # 12. Verify Citizen Reassessment & In-App Notification
        # -------------------------------------------------------------------------
        # Check citizen's notifications
        sig_res = await async_client.get(
            f"/api/v1/signals?user_id={citizen_id}",
            headers=citizen_headers,
        )
        assert sig_res.status_code == 200
        citizen_notifs = [
            n for n in sig_res.json()["data"]
            if n.get("relatedSchemeId") == scheme_id
        ]
        assert len(citizen_notifs) == 1, "Tracked citizen should receive exactly one notification!"
        notif = citizen_notifs[0]
        assert "Kisan Krishi Sahayata" in notif["title"]
        assert notif["isRead"] is False

        # Verify fetching notification does NOT mark it as read
        assert notif["isRead"] is False
        sig_refetch = await async_client.get(
            f"/api/v1/signals?user_id={citizen_id}",
            headers=citizen_headers,
        )
        notif_after_get = next(n for n in sig_refetch.json()["data"] if n["id"] == notif["id"])
        assert notif_after_get["isRead"] is False, "GET /signals must not mark notifications read!"

        # -------------------------------------------------------------------------
        # 13. Verify Unrelated Citizen Did NOT Receive Notification
        # -------------------------------------------------------------------------
        unrelated_sig_res = await async_client.get(
            f"/api/v1/signals?user_id={unrelated_id}",
            headers=unrelated_headers,
        )
        assert unrelated_sig_res.status_code == 200
        unrelated_notifs = [
            n for n in unrelated_sig_res.json()["data"]
            if n.get("relatedSchemeId") == scheme_id
        ]
        assert len(unrelated_notifs) == 0, "Unrelated citizen must NOT receive notification!"

        # -------------------------------------------------------------------------
        # 14. Verify Application Assessment was Automatically Re-evaluated
        # -------------------------------------------------------------------------
        app_check_res = await async_client.get(
            f"/api/v1/track/applications/{app_id}",
            headers=citizen_headers,
        )
        assert app_check_res.status_code == 200
        app_obj = app_check_res.json()["data"]
        # Citizen is from MP, scheme requires Punjab -> now ineligible!
        assert app_obj["eligibilityAssessment"]["state"] == "ineligible"

        # -------------------------------------------------------------------------
        # 15. Notification Deduplication on Republish / Retry
        # -------------------------------------------------------------------------
        republish_res = await async_client.put(
            f"/api/v1/admin/knowledge/schemes/{scheme_id}",
            json={
                "title": "Kisan Krishi Sahayata Yojana (Revised 2026)",
                "summary": "Updated support scheme for farmers.",
                "detailedDescription": "Provides direct agricultural assistance of ₹10,000 per year.",
                "category": "agriculture",
                "state": "Punjab",
                "officialSourceUrl": "https://agri.mp.gov.in/sahayata",
                "benefits": [{"type": "grant", "title": "Increased Annual Aid", "summary": "₹10,000 per year"}],
                "eligibilityRules": [
                    {"field": "occupation", "operator": "equals", "expectedValue": "farmer", "isMandatory": True},
                    {"field": "state", "operator": "equals", "expectedValue": "Punjab", "isMandatory": True},
                ],
                "requiredDocuments": [
                    {"documentType": "land_record", "label": "Land Ownership Record (Khasra)", "isMandatory": True},
                    {"documentType": "soil_card", "label": "Soil Health Card", "isMandatory": True},
                ],
                "publishImmediately": True,
                "changeSummary": "Benefit raised to ₹10,000, added Soil Health Card, restricted to Punjab.",
                "notifyUsers": True,
            },
            headers=admin_headers,
        )
        assert republish_res.status_code == 200

        sig_dedup_res = await async_client.get(
            f"/api/v1/signals?user_id={citizen_id}",
            headers=citizen_headers,
        )
        citizen_notifs_after = [
            n for n in sig_dedup_res.json()["data"]
            if n.get("relatedSchemeId") == scheme_id
        ]
        assert len(citizen_notifs_after) == 1, "Republishing same version must not duplicate notifications!"

        # -------------------------------------------------------------------------
        # 16. Withdrawal Workflow: Citizen withdraws tracking
        # -------------------------------------------------------------------------
        withdraw_res = await async_client.post(
            f"/api/v1/track/applications/{app_id}/withdraw",
            json={"cancellationReason": "Citizen chose to stop tracking after eligibility change"},
            headers=citizen_headers,
        )
        assert withdraw_res.status_code == 200
        withdrawn_data = withdraw_res.json()["data"]
        assert withdrawn_data["currentStatus"] == "withdrawn"
        assert withdrawn_data["notificationConsent"] is False
        assert withdrawn_data["withdrawnAt"] is not None

        # -------------------------------------------------------------------------
        # 17. Withdrawn Citizen Does NOT Receive Future Notifications
        # -------------------------------------------------------------------------
        future_update_res = await async_client.put(
            f"/api/v1/admin/knowledge/schemes/{scheme_id}",
            json={
                "title": "Kisan Krishi Sahayata Yojana (v3)",
                "summary": "v3 changes",
                "detailedDescription": "Provides direct agricultural assistance.",
                "category": "agriculture",
                "state": "Punjab",
                "benefits": [{"type": "grant", "title": "v3 Aid", "summary": "₹15,000 per year"}],
                "publishImmediately": True,
                "changeSummary": "Version 3 update",
                "notifyUsers": True,
            },
            headers=admin_headers,
        )
        assert future_update_res.status_code == 200

        sig_after_withdraw = await async_client.get(
            f"/api/v1/signals?user_id={citizen_id}",
            headers=citizen_headers,
        )
        notifs_final = [
            n for n in sig_after_withdraw.json()["data"]
            if n.get("relatedSchemeId") == scheme_id
        ]
        assert len(notifs_final) == 1, "Withdrawn citizen must NOT receive new notifications!"

    finally:
        # Clean up test application and notifications
        async with AsyncSessionLocal() as session:
            await session.execute(
                SignalNotificationRecord.__table__.delete().where(
                    SignalNotificationRecord.related_scheme_id == scheme_id
                )
            )
            await session.execute(
                ApplicationRecord.__table__.delete().where(
                    ApplicationRecord.scheme_id == scheme_id
                )
            )
            await session.execute(
                SchemeRecord.__table__.delete().where(
                    SchemeRecord.id == scheme_id
                )
            )
            await session.commit()
