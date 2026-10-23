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


@pytest.mark.asyncio
async def test_track_scheme_one_step_success_and_deduplication(async_client: AsyncClient):
    user_id = "user-synth-001"
    scheme_id = "pm-kisan"

    # 1. First explicit registration
    response = await async_client.post(
        "/api/v1/track/applications",
        json={
            "userId": user_id,
            "schemeId": scheme_id,
            "status": "demo_registered",
            "source": "voice",
        },
        headers={"X-User-Id": user_id},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    app_data = payload["data"]
    app_id = app_data["id"]
    assert app_data["userId"] == user_id
    assert app_data["schemeId"] == scheme_id
    assert app_data["currentStatus"] == "demo_registered"
    assert "Demo Registered" in app_data["statusLabel"]
    assert app_data["confirmationCheckpoints"]["isDemoEnrollment"] is True

    # 2. Duplicate registration idempotency
    dup_res = await async_client.post(
        "/api/v1/track/applications",
        json={
            "userId": user_id,
            "schemeId": scheme_id,
            "status": "demo_registered",
            "source": "text_chat",
        },
        headers={"X-User-Id": user_id},
    )
    assert dup_res.status_code == 200
    dup_payload = dup_res.json()
    assert dup_payload["data"]["id"] == app_id  # Same record returned without creating duplicate

    # 3. Clean up via untrack
    del_res = await async_client.delete(
        f"/api/v1/track/applications/{app_id}",
        headers={"X-User-Id": user_id},
    )
    assert del_res.status_code == 200
    assert del_res.json()["data"]["success"] is True


@pytest.mark.asyncio
async def test_track_scheme_idor_forbidden(async_client: AsyncClient):
    response = await async_client.post(
        "/api/v1/track/applications",
        json={
            "userId": "user-synth-001",
            "schemeId": "pm-kisan",
            "status": "demo_registered",
        },
        headers={"X-User-Id": "user-synth-002"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_track_synthetic_scheme_rejected(async_client: AsyncClient):
    """Negative test: synthetic test schemes cannot be enrolled in citizen tracking."""
    response = await async_client.post(
        "/api/v1/track/applications",
        json={
            "userId": "user-synth-001",
            "schemeId": "synth-student_scholarships-001",
            "status": "demo_registered",
        },
        headers={"X-User-Id": "user-synth-001"},
    )
    assert response.status_code in (400, 422)
    payload = response.json()
    assert payload["success"] is False
    assert "synthetic" in str(payload["error"]).lower()


@pytest.mark.asyncio
async def test_track_duplicate_returns_is_already_tracked_flag(async_client: AsyncClient):
    """Registering an already tracked scheme returns isAlreadyTracked=True without duplicating."""
    user_id = "user-synth-001"
    scheme_id = "pm-kisan"

    # First call
    res1 = await async_client.post(
        "/api/v1/track/applications",
        json={
            "userId": user_id,
            "schemeId": scheme_id,
            "status": "demo_registered",
        },
        headers={"X-User-Id": user_id},
    )
    assert res1.status_code == 200

    # Second call (duplicate)
    res2 = await async_client.post(
        "/api/v1/track/applications",
        json={
            "userId": user_id,
            "schemeId": scheme_id,
            "status": "demo_registered",
        },
        headers={"X-User-Id": user_id},
    )
    assert res2.status_code == 200
    data2 = res2.json()["data"]
    assert data2["isAlreadyTracked"] is True
    assert data2["id"] == res1.json()["data"]["id"]

    # Clean up
    await async_client.delete(f"/api/v1/track/applications/{data2['id']}", headers={"X-User-Id": user_id})


@pytest.mark.asyncio
async def test_initiate_registration_returns_questions_and_preparation_status(async_client: AsyncClient):
    """Initiating registration for a published scheme returns scheme-specific questions."""
    user_id = "user-synth-001"
    res = await async_client.post(
        "/api/v1/track/applications/initiate",
        json={"userId": user_id, "schemeId": "pm-kisan"},
        headers={"X-User-Id": user_id},
    )
    assert res.status_code == 200
    payload = res.json()
    assert payload["success"] is True
    data = payload["data"]
    assert data["schemeId"] == "pm-kisan"
    assert "applicationId" in data
    assert data["preparationStatus"] == "collecting_information"
    assert isinstance(data["questions"], list)
    assert len(data["questions"]) > 0

    app_id = data["applicationId"]

    # Clean up
    await async_client.delete(f"/api/v1/track/applications/{app_id}", headers={"X-User-Id": user_id})


@pytest.mark.asyncio
async def test_initiate_registration_excludes_synthetic_and_draft_schemes(async_client: AsyncClient):
    """Initiating registration rejects synthetic or non-published schemes."""
    user_id = "user-synth-001"
    # Synthetic scheme
    res_synth = await async_client.post(
        "/api/v1/track/applications/initiate",
        json={"userId": user_id, "schemeId": "synth-student_scholarships-001"},
        headers={"X-User-Id": user_id},
    )
    assert res_synth.status_code in (400, 422)

    # Non-existent scheme
    res_404 = await async_client.post(
        "/api/v1/track/applications/initiate",
        json={"userId": user_id, "schemeId": "fake-non-existent-scheme"},
        headers={"X-User-Id": user_id},
    )
    assert res_404.status_code == 404


@pytest.mark.asyncio
async def test_registration_lifecycle_prep_confirm_and_reassess(async_client: AsyncClient):
    """Full lifecycle: initiate -> update prep -> confirm -> assess -> reassess -> withdraw."""
    user_id = "user-synth-001"

    # 1. Initiate
    init_res = await async_client.post(
        "/api/v1/track/applications/initiate",
        json={"userId": user_id, "schemeId": "pm-kisan"},
        headers={"X-User-Id": user_id},
    )
    assert init_res.status_code == 200
    app_id = init_res.json()["data"]["applicationId"]

    # 2. Update preparation with collected answers
    prep_res = await async_client.put(
        f"/api/v1/track/applications/{app_id}/preparation",
        json={
            "collectedData": {"land_holding_acres": "2.5", "aadhaar_linked_bank": "yes"},
            "preparationStatus": "ready_for_review",
        },
        headers={"X-User-Id": user_id},
    )
    assert prep_res.status_code == 200
    prep_data = prep_res.json()["data"]
    assert prep_data["preparationStatus"] == "ready_for_review"
    assert prep_data["collectedData"]["land_holding_acres"] == "2.5"

    # 3. Explicit final confirmation with notification consent
    confirm_res = await async_client.post(
        f"/api/v1/track/applications/{app_id}/confirm",
        json={"notificationConsent": True},
        headers={"X-User-Id": user_id},
    )
    assert confirm_res.status_code == 200
    conf_data = confirm_res.json()["data"]
    assert conf_data["currentStatus"] == "tracked"
    assert conf_data["notificationConsent"] is True
    assert conf_data["registrationConfirmedAt"] is not None
    assert conf_data["eligibilityAssessment"] is not None
    assert conf_data["schemeVersionChecked"] is not None

    # 4. Confirmation retry idempotency
    retry_res = await async_client.post(
        f"/api/v1/track/applications/{app_id}/confirm",
        json={"notificationConsent": True},
        headers={"X-User-Id": user_id},
    )
    assert retry_res.status_code == 200
    assert retry_res.json()["data"]["id"] == app_id

    # 5. Reassess eligibility endpoint
    reassess_res = await async_client.post(
        f"/api/v1/track/applications/{app_id}/reassess",
        headers={"X-User-Id": user_id},
    )
    assert reassess_res.status_code == 200
    reassess_data = reassess_res.json()["data"]
    assert reassess_data["applicationId"] == app_id
    assert "overallStatus" in reassess_data
    assert "caveats" in reassess_data
    assert len(reassess_data["caveats"]) > 0

    # 6. User withdrawal
    withdraw_res = await async_client.post(
        f"/api/v1/track/applications/{app_id}/withdraw",
        json={"cancellationReason": "Testing user withdrawal workflow"},
        headers={"X-User-Id": user_id},
    )
    assert withdraw_res.status_code == 200
    withdraw_data = withdraw_res.json()["data"]
    assert withdraw_data["currentStatus"] == "withdrawn"
    assert withdraw_data["withdrawnAt"] is not None
    assert withdraw_data["cancellationReason"] == "Testing user withdrawal workflow"

    # 7. Clean up
    await async_client.delete(f"/api/v1/track/applications/{app_id}", headers={"X-User-Id": user_id})


@pytest.mark.asyncio
async def test_registration_endpoints_idor_protection(async_client: AsyncClient):
    """Other users cannot initiate, prepare, confirm, reassess, or withdraw someone else's record."""
    owner_id = "user-synth-001"
    attacker_id = "user-synth-002"

    init_res = await async_client.post(
        "/api/v1/track/applications/initiate",
        json={"userId": owner_id, "schemeId": "pm-kisan"},
        headers={"X-User-Id": owner_id},
    )
    assert init_res.status_code == 200
    app_id = init_res.json()["data"]["applicationId"]

    # Attacker tries to update preparation
    res1 = await async_client.put(
        f"/api/v1/track/applications/{app_id}/preparation",
        json={"collectedData": {"hacked": True}},
        headers={"X-User-Id": attacker_id},
    )
    assert res1.status_code == 403

    # Attacker tries to confirm
    res2 = await async_client.post(
        f"/api/v1/track/applications/{app_id}/confirm",
        json={"notificationConsent": True},
        headers={"X-User-Id": attacker_id},
    )
    assert res2.status_code == 403

    # Attacker tries to reassess
    res3 = await async_client.post(
        f"/api/v1/track/applications/{app_id}/reassess",
        headers={"X-User-Id": attacker_id},
    )
    assert res3.status_code == 403

    # Attacker tries to withdraw
    res4 = await async_client.post(
        f"/api/v1/track/applications/{app_id}/withdraw",
        json={"cancellationReason": "Unauthorized cancellation"},
        headers={"X-User-Id": attacker_id},
    )
    assert res4.status_code == 403

    # Clean up
    await async_client.delete(f"/api/v1/track/applications/{app_id}", headers={"X-User-Id": owner_id})
