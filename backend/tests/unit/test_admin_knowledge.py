"""Unit and integration tests for Admin Knowledge Management, RAG lifecycle, and isolation."""

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import settings
from app.main import create_application


@pytest.fixture
def app():
    return create_application()


@pytest.fixture
def admin_headers():
    return {"X-Admin-Key": settings.ADMIN_API_KEY}


@pytest.mark.asyncio
async def test_admin_schemes_unauthorized_rejection(app):
    """Admin endpoints must reject requests lacking valid X-Admin-Key."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Missing header
        res1 = await client.get("/api/v1/admin/knowledge/schemes")
        assert res1.status_code in (403, 422)

        # Invalid key
        res2 = await client.get(
            "/api/v1/admin/knowledge/schemes",
            headers={"X-Admin-Key": "invalid-secret-key"},
        )
        assert res2.status_code == 403
        data = res2.json()
        assert "Invalid administrator authorization key" in str(data)


@pytest.mark.asyncio
async def test_admin_schemes_list_authorized(app, admin_headers):
    """Authenticated administrators can list canonical schemes with provenance and verification date."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.get("/api/v1/admin/knowledge/schemes", headers=admin_headers)
        assert res.status_code == 200
        data = res.json()
        assert data["success"] is True
        schemes = data["data"]
        assert len(schemes) > 0
        first = schemes[0]
        assert "id" in first
        assert "title" in first
        assert "sourceProvenance" in first
        assert "publicationStatus" in first


@pytest.mark.asyncio
async def test_admin_scheme_edit_reindexes_rag_immediately(app, admin_headers):
    """Editing a canonical scheme immediately updates SQLite RAG chunks without restarting."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Create a dedicated test scheme with valid benefits
        test_scheme_slug = "test-instant-rag-scheme"
        create_payload = {
            "title": "Test Welfare Scheme For Immediate RAG",
            "slug": test_scheme_slug,
            "summary": "Initial summary for test scheme.",
            "detailedDescription": "Initial detailed description with criteria.",
            "category": "Agriculture",
            "officialSourceUrl": "https://india.gov.in/schemes/test-instant",
            "benefits": [{"type": "grant", "title": "Direct Aid", "summary": "Direct cash grant of ₹5,000"}],
            "eligibilityRules": [{"label": "Farmer", "description": "Must be an active landholder"}],
            "requiredDocuments": [{"label": "Land Record", "description": "Khasra/Khatauni"}],
            "changeSummary": "Created test scheme",
            "isVerifiedOfficialFact": False,
            "publishImmediately": True,
            "notifyUsers": False,
        }

        # Check if already exists from prior run and handle gracefully
        await client.post(
            "/api/v1/admin/knowledge/schemes",
            json=create_payload,
            headers=admin_headers,
        )

        scheme_id = test_scheme_slug

        # 2. Update scheme with a distinct unique policy token
        unique_token = "RAG_INSTANT_TEST_TOKEN_2026"
        payload = {
            "title": "Test Welfare Scheme (Updated Policy)",
            "summary": f"Updated summary containing {unique_token} for immediate retrieval.",
            "detailedDescription": f"Detailed policy specifications including {unique_token} verified criteria.",
            "category": "Agriculture",
            "officialSourceUrl": "https://india.gov.in/schemes/test-instant",
            "benefits": [{"type": "grant", "title": "Direct Aid", "summary": f"Grant with {unique_token}"}],
            "eligibilityRules": [{"label": "Farmer", "description": "Must be an active landholder"}],
            "requiredDocuments": [{"label": "Land Record", "description": "Khasra/Khatauni"}],
            "changeSummary": "Automated regression verification of instant RAG re-chunking",
            "isVerifiedOfficialFact": False,
            "publishImmediately": True,
            "notifyUsers": True,
        }

        edit_res = await client.put(
            f"/api/v1/admin/knowledge/schemes/{scheme_id}",
            json=payload,
            headers=admin_headers,
        )
        assert edit_res.status_code == 200
        edit_data = edit_res.json()
        assert edit_data["success"] is True
        assert unique_token in edit_data["data"]["summary"]

        # 3. Verify Preview RAG immediately returns the updated record
        preview_res = await client.post(
            "/api/v1/admin/knowledge/preview-rag",
            json={"query": unique_token},
            headers=admin_headers,
        )
        assert preview_res.status_code == 200
        preview_data = preview_res.json()["data"]
        assert preview_data["retrievedChunksCount"] > 0
        top_chunk_text = preview_data["chunks"][0]["text"]
        assert unique_token in top_chunk_text


@pytest.mark.asyncio
async def test_admin_scheme_draft_and_unpublish_excludes_from_rag(app, admin_headers):
    """Draft and unpublished schemes must NEVER be retrievable by citizen RAG queries."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        test_slug = "test-confidential-draft-scheme"
        draft_token = "CONFIDENTIAL_DRAFT_SECRET_TOKEN_999"

        # 1. Create as draft (publishImmediately=False)
        create_res = await client.post(
            "/api/v1/admin/knowledge/schemes",
            json={
                "title": "Confidential Draft Policy",
                "slug": test_slug,
                "summary": f"Secret draft details: {draft_token}",
                "detailedDescription": f"This is an unapproved policy draft containing {draft_token}.",
                "category": "education",
                "officialSourceUrl": "https://india.gov.in/draft",
                "publishImmediately": False,
                "changeSummary": "Initial draft saved",
                "notifyUsers": False,
            },
            headers=admin_headers,
        )
        # If exists, unpublish it
        if create_res.status_code != 200:
            await client.post(f"/api/v1/admin/knowledge/schemes/{test_slug}/unpublish", headers=admin_headers)

        # 2. Verify RAG search CANNOT find the draft token
        preview1 = await client.post(
            "/api/v1/admin/knowledge/preview-rag",
            json={"query": draft_token},
            headers=admin_headers,
        )
        assert preview1.status_code == 200
        chunks1 = preview1.json()["data"]["chunks"]
        assert not any(draft_token in c["text"] for c in chunks1), "Draft content must NOT appear in RAG results!"

        # 3. Now publish the scheme
        pub_res = await client.post(
            f"/api/v1/admin/knowledge/schemes/{test_slug}/publish",
            headers=admin_headers,
        )
        assert pub_res.status_code == 200
        assert pub_res.json()["data"]["publicationStatus"] == "published"

        # 4. Verify RAG search CAN now find it immediately
        preview2 = await client.post(
            "/api/v1/admin/knowledge/preview-rag",
            json={"query": draft_token},
            headers=admin_headers,
        )
        assert preview2.status_code == 200
        chunks2 = preview2.json()["data"]["chunks"]
        assert any(draft_token in c["text"] for c in chunks2), "Published content must appear in RAG immediately!"

        # 5. Unpublish the scheme
        unpub_res = await client.post(
            f"/api/v1/admin/knowledge/schemes/{test_slug}/unpublish",
            headers=admin_headers,
        )
        assert unpub_res.status_code == 200
        assert unpub_res.json()["data"]["publicationStatus"] == "draft"

        # 6. Verify RAG search CANNOT find it anymore
        preview3 = await client.post(
            "/api/v1/admin/knowledge/preview-rag",
            json={"query": draft_token},
            headers=admin_headers,
        )
        assert preview3.status_code == 200
        chunks3 = preview3.json()["data"]["chunks"]
        assert not any(draft_token in c["text"] for c in chunks3), "Unpublished content must be revoked from RAG!"


@pytest.mark.asyncio
async def test_knowledge_repository_integrity_report(app, admin_headers):
    """Auditing the knowledge repository confirms 100% self-hosted isolation without external polling."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.get(
            "/api/v1/admin/knowledge/repository/integrity",
            headers=admin_headers,
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["externalNetworkIsolationVerified"] is True
        assert "SQLite" in data["storageProvider"]
        assert data["totalSchemesCount"] > 0
        assert data["activeRAGDocumentsCount"] > 0
        assert data["activeRAGChunksCount"] > 0


@pytest.mark.asyncio
async def test_published_revision_notifies_tracked_citizens(app, admin_headers):
    """When a published scheme is edited with meaningful changes, tracked citizens receive notifications."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        test_user = "user-synth-001"
        scheme_id = "pm-kisan"

        # 1. Citizen tracks the scheme
        track_res = await client.post(
            "/api/v1/track/applications",
            json={
                "userId": test_user,
                "schemeId": scheme_id,
                "status": "demo_registered",
            },
            headers={"X-User-Id": test_user},
        )
        assert track_res.status_code == 200
        app_id = track_res.json()["data"]["id"]

        # 2. Get current scheme details to edit
        scheme_detail = await client.get(f"/api/v1/admin/knowledge/schemes/{scheme_id}", headers=admin_headers)
        assert scheme_detail.status_code == 200
        s_data = scheme_detail.json()["data"]

        # 3. Publish meaningful revision (e.g., adding an updated document requirement)
        revised_docs = list(s_data["requiredDocuments"] or [])
        revised_docs.append({
            "code": "e_kyc",
            "label": "Aadhaar e-KYC Verification Certificate",
            "description": "Mandatory biometric e-KYC update for DBT installment verification.",
            "isMandatory": True,
        })

        edit_res = await client.put(
            f"/api/v1/admin/knowledge/schemes/{scheme_id}",
            json={
                "title": s_data["title"],
                "tagline": s_data["tagline"],
                "summary": s_data["summary"],
                "detailedDescription": s_data["detailedDescription"],
                "category": s_data["category"],
                "jurisdiction": s_data["jurisdiction"],
                "state": s_data["state"],
                "targetAudience": s_data["targetAudience"],
                "benefits": s_data["benefits"],
                "eligibilityRules": s_data["eligibilityRules"],
                "requiredDocuments": revised_docs,
                "deadlineInfo": s_data["deadlineInfo"] or {},
                "officialSourceUrl": s_data["officialSource"].get("officialPortalUrl", "https://pmkisan.gov.in"),
                "applicationSteps": s_data["applicationSteps"],
                "changeSummary": "Mandatory e-KYC document requirement added",
                "publishImmediately": True,
                "notifyUsers": True,
            },
            headers=admin_headers,
        )
        assert edit_res.status_code == 200

        # 4. Citizen retrieves notifications
        sig_res = await client.get(
            f"/api/v1/signals?user_id={test_user}",
            headers={"X-User-Id": test_user},
        )
        assert sig_res.status_code == 200
        notifications = sig_res.json()["data"]
        tracked_notif = next(
            (n for n in notifications if n.get("relatedSchemeId") == scheme_id and "Mandatory e-KYC" in n.get("message", "")),
            None,
        )
        assert tracked_notif is not None, "Tracked citizen must receive revision change notification"
        assert "Update to a scheme you are tracking" in tracked_notif["message"] or "Mandatory e-KYC" in tracked_notif["message"]

        # 5. Clean up tracked application
        del_res = await client.delete(
            f"/api/v1/track/applications/{app_id}",
            headers={"X-User-Id": test_user},
        )
        assert del_res.status_code == 200

        # 6. Verify unrelated citizen received no notifications for this scheme
        unrelated_user = "user-synth-002"
        sig_unrelated = await client.get(
            f"/api/v1/signals?user_id={unrelated_user}",
            headers={"X-User-Id": unrelated_user},
        )
        unrelated_notifs = [
            n for n in sig_unrelated.json()["data"]
            if n.get("category") == "tracked_scheme_update" and n.get("relatedSchemeId") == scheme_id and "Mandatory e-KYC" in n.get("message", "")
        ]
        assert len(unrelated_notifs) == 0, "Unrelated citizen must NOT receive notification for untracked scheme"

        # 7. Another revision published after untrack must NOT notify test_user
        edit2_res = await client.put(
            f"/api/v1/admin/knowledge/schemes/{scheme_id}",
            json={
                "title": s_data["title"],
                "tagline": s_data["tagline"],
                "summary": s_data["summary"],
                "detailedDescription": s_data["detailedDescription"],
                "category": s_data["category"],
                "jurisdiction": s_data["jurisdiction"],
                "state": s_data["state"],
                "targetAudience": s_data["targetAudience"],
                "benefits": s_data["benefits"],
                "eligibilityRules": s_data["eligibilityRules"],
                "requiredDocuments": revised_docs,
                "deadlineInfo": {"status": "extended", "nextCutoff": "2026-12-31"},
                "officialSourceUrl": s_data["officialSource"].get("officialPortalUrl", "https://pmkisan.gov.in"),
                "applicationSteps": s_data["applicationSteps"],
                "changeSummary": "Deadline extended post-untrack",
                "publishImmediately": True,
                "notifyUsers": True,
            },
            headers=admin_headers,
        )
        assert edit2_res.status_code == 200

        sig_res2 = await client.get(
            f"/api/v1/signals?user_id={test_user}",
            headers={"X-User-Id": test_user},
        )
        assert sig_res2.status_code == 200
        post_untrack_notifs = [n for n in sig_res2.json()["data"] if "post-untrack" in n.get("message", "")]
        assert len(post_untrack_notifs) == 0, "Untracked citizen must NOT receive future notifications for that scheme"


