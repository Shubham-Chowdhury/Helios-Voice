"""Comprehensive Integration and Unit Tests for the Helios-Voice Automation Pipeline.

Verifies:
1. Text report pipeline from input to persistence & notification
2. Voice note pipeline with real audio transcription & multi-language handling
3. Live knowledge updates:
   - Test A: Draft exclusion
   - Test B: Publish propagation
   - Test C: Edit propagation
   - Test D: Unpublish revocation
4. Downstream deterministic eligibility vs RAG routing
5. Idempotency & duplicate prevention
6. Government-website isolation
"""

import io
import os
import subprocess
import uuid
import wave

import pytest
from httpx import AsyncClient
from sqlalchemy import delete, select

from app.core.config import settings
from app.db.session import AsyncSessionLocal
from app.models.automation import AutomationReportRecord
from app.models.rag import RAGChunkRecord, RAGDocumentRecord
from app.models.scheme import SchemeRecord
from app.models.signals import SignalNotificationRecord
from app.models.user import UserProfileRecord, UserRecord
from app.services.pipeline.audio_transcriber import detect_language_from_text
from app.services.pipeline.extractor import extract_from_text


def generate_test_speech_wav(phrase: str) -> bytes:
    """Generate real speech WAV audio bytes using Windows SAPI if available, or synthetic wave."""
    try:
        tmp_file = f"temp_test_speech_{uuid.uuid4().hex[:6]}.wav"
        cmd = [
            "powershell",
            "-NoProfile",
            "-Command",
            f"Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SetOutputToWaveFile('{tmp_file}'); $s.Speak('{phrase}'); $s.Dispose()",
        ]
        res = subprocess.run(cmd, check=False, capture_output=True, timeout=10)
        if res.returncode == 0 and os.path.exists(tmp_file):
            with open(tmp_file, "rb") as f:
                data = f.read()
            os.remove(tmp_file)
            if len(data) > 1000:
                return data
    except (subprocess.SubprocessError, OSError):
        pass

    # Fallback to standard PCM wave bytes
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b"\x00\x00" * 8000)
    return buf.getvalue()


# =========================================================================
# 1. Extraction Unit Tests
# =========================================================================

def test_demographic_and_intent_extraction_english():
    text = "I am a 35 years old farmer living in Uttar Pradesh with annual income below 1 lakh."
    extracted = extract_from_text(text)
    assert extracted.demographics.get("state") == "Uttar Pradesh"
    assert extracted.demographics.get("occupation") == "farmer"
    assert extracted.demographics.get("age") == 35
    assert extracted.demographics.get("income_bracket") == "below_1_lakh"
    assert extracted.inquiry_type == "profile_report"
    assert extracted.requires_rag is False  # Purposely skipped for pure demographic profile
    assert extracted.requires_matching is True


def test_demographic_and_intent_extraction_hindi():
    text = "मैं बिहार का एक किसान हूँ, उम्र 42 वर्ष, बीपीएल परिवार, मुझे पीएम किसान योजना के बारे में जानना है।"
    extracted = extract_from_text(text)
    assert extracted.demographics.get("state") == "Bihar"
    assert extracted.demographics.get("occupation") == "farmer"
    assert extracted.demographics.get("age") == 42
    assert extracted.demographics.get("income_bracket") == "below_1_lakh"
    assert extracted.inquiry_type == "hybrid"
    assert extracted.requires_rag is True
    assert extracted.requires_matching is True


def test_language_detection_hindi_english_hinglish():
    assert detect_language_from_text("नमस्ते, क्या मुझे छात्रवृत्ति मिल सकती है?") == "hi"
    assert detect_language_from_text("What are the eligible schemes for farmers in India?") == "en"
    assert detect_language_from_text("Mera kisan yojana ka aavedan status kaise check kare?") == "hinglish"


# =========================================================================
# 2. Text Report Pipeline Tests
# =========================================================================

@pytest.mark.asyncio
async def test_text_report_scheme_inquiry_with_grounded_rag(async_client: AsyncClient):
    """Verify text inquiry retrieves published knowledge from our internal store."""
    payload = {
        "text": "What benefits are provided under Pradhan Mantri Kisan Samman Nidhi?",
        "language": "en",
    }
    response = await async_client.post("/api/v1/pipeline/text-report", json=payload)
    assert response.status_code == 200
    res = response.json()
    assert res["success"] is True
    data = res["data"]

    assert data["channel"] == "text_report"
    assert data["ragRetrievalPerformed"] is True
    assert len(data["retrievedDocumentIds"]) >= 1
    assert data["decision"] in ("accepted", "needs_review")
    assert "₹6,000" in data["groundedAnswer"] or "PM-KISAN" in data["groundedAnswer"]
    assert "correlationId" in data
    assert "reportId" in data

    # Verify database persistence
    async with AsyncSessionLocal() as session:
        saved = await session.get(AutomationReportRecord, data["reportId"])
        assert saved is not None
        assert saved.correlation_id == data["correlationId"]
        assert saved.rag_retrieval_performed is True


@pytest.mark.asyncio
async def test_text_report_demographic_only_skips_rag_and_runs_matching(async_client: AsyncClient):
    """Verify purely demographic profile intentionally skips RAG and runs deterministic matching."""
    payload = {
        "text": "I am a 32 years old artisan and craftsperson living in Rajasthan with income 1 to 2.5 lakh.",
        "language": "en",
    }
    response = await async_client.post("/api/v1/pipeline/text-report", json=payload)
    assert response.status_code == 200
    res = response.json()
    assert res["success"] is True
    data = res["data"]

    # RAG intentionally skipped
    assert data["ragRetrievalPerformed"] is False
    assert len(data["retrievedDocumentIds"]) == 0
    # Matching performed
    assert len(data["matchedSchemeIds"]) >= 1
    assert data["topSchemeId"] is not None
    assert data["decision"] in ("accepted", "needs_review")


# =========================================================================
# 3. Voice Note Pipeline Tests
# =========================================================================

@pytest.mark.asyncio
async def test_voice_note_pipeline_real_audio(async_client: AsyncClient, monkeypatch: pytest.MonkeyPatch):
    """Verify real voice note upload, Whisper transcription, and downstream processing."""
    # Ensure active Groq key is restored for live Whisper transcription
    from dotenv import dotenv_values
    env_vals = dotenv_values(os.path.join(os.path.dirname(__file__), "../../.env"))
    groq_key = env_vals.get("GROQ_API_KEY")

    if not groq_key or "your_" in groq_key:
        pytest.skip("GROQ_API_KEY not configured for live speech transcription test.")

    monkeypatch.setattr(settings, "GROQ_API_KEY", groq_key)

    phrase = "What welfare benefits are provided for farmers under PM Kisan?"
    audio_bytes = generate_test_speech_wav(phrase)

    files = {
        "audio_file": ("farmer_query.wav", io.BytesIO(audio_bytes), "audio/wav"),
    }
    data = {
        "language": "en",
    }

    response = await async_client.post("/api/v1/pipeline/voice-note", files=files, data=data)
    assert response.status_code == 200
    res = response.json()
    assert res["success"] is True
    res_data = res["data"]

    assert res_data["channel"] == "voice_note"
    assert res_data["transcription"] is not None
    assert len(res_data["transcription"].split()) >= 3
    assert res_data["transcriptionConfidence"] is not None
    assert res_data["transcriptionConfidence"] >= 0.50
    assert res_data["ragRetrievalPerformed"] is True
    assert len(res_data["retrievedDocumentIds"]) >= 1
    assert "correlationId" in res_data
    assert "reportId" in res_data


@pytest.mark.asyncio
async def test_voice_note_clarification_on_empty_or_silent_audio(async_client: AsyncClient):
    """Verify low-confidence or silent audio requests user clarification."""
    silent_bytes = b"\x00" * 30  # Very small / empty buffer

    files = {
        "audio_file": ("silent.wav", io.BytesIO(silent_bytes), "audio/wav"),
    }
    data = {"language": "hi"}

    response = await async_client.post("/api/v1/pipeline/voice-note", files=files, data=data)
    assert response.status_code == 200
    res = response.json()
    assert res["success"] is True
    res_data = res["data"]

    assert res_data["decision"] == "clarification_needed"
    assert "दोबारा बोलें" in res_data["spokenResponse"] or "Audio" in res_data["spokenResponse"]


# =========================================================================
# 4. Idempotency & Duplicate Prevention
# =========================================================================

@pytest.mark.asyncio
async def test_pipeline_idempotency_duplicate_prevention(async_client: AsyncClient):
    """Verify duplicate submission returns cached outcome without duplicate notification."""
    idempotency_key = f"idem-key-{uuid.uuid4().hex[:10]}"
    payload = {
        "text": "What is the subsidy under solar rooftop scheme?",
        "language": "en",
        "idempotencyKey": idempotency_key,
    }

    # First submission
    r1 = await async_client.post("/api/v1/pipeline/text-report", json=payload)
    assert r1.status_code == 200
    d1 = r1.json()["data"]
    assert d1["isDuplicateRetry"] is False

    # Second submission with identical idempotency key
    r2 = await async_client.post("/api/v1/pipeline/text-report", json=payload)
    assert r2.status_code == 200
    d2 = r2.json()["data"]

    assert d2["isDuplicateRetry"] is True
    assert d2["reportId"] == d1["reportId"]
    assert d2["notificationStatus"] == "skipped_duplicate"


# =========================================================================
# 5. Live Knowledge Lifecycle: Tests A, B, C, D
# =========================================================================

@pytest.mark.asyncio
async def test_live_knowledge_updates_tests_a_b_c_d(async_client: AsyncClient):
    """Test A (Draft exclusion), Test B (Publish propagation), Test C (Edit propagation), Test D (Unpublish)."""
    admin_headers = {"X-Admin-Key": settings.ADMIN_API_KEY}
    test_token = f"TOKEN-DRONE-GRANT-{uuid.uuid4().hex[:6]}"
    scheme_id = f"scheme-test-life-{uuid.uuid4().hex[:6]}"

    # -------------------------------------------------------------
    # Step 1: Create Scheme as DRAFT with unique fact
    # -------------------------------------------------------------
    save_payload = {
        "slug": scheme_id,
        "title": f"Special Harit Krishi Drone Scheme {test_token}",
        "tagline": "Agri Drone Assistance",
        "summary": f"Unique grant of 85 percent subsidy for drone purchase under token {test_token}.",
        "detailedDescription": f"Department of Agriculture announces token {test_token} providing drone subsidies.",
        "category": "agriculture",
        "jurisdiction": "central",
        "state": "All India",
        "benefits": [{"title": "Drone Subsidy", "summary": f"85 percent subsidy for drone purchase under {test_token}"}],
        "eligibilityRules": [{"label": "Land", "description": "Farmers with agricultural land"}],
        "requiredDocuments": [{"label": "Aadhaar", "description": "National ID"}],
        "applicationSteps": [{"title": "Apply", "description": "Submit form online"}],
        "deadlineInfo": {"expiryDate": "2027-12-31"},
        "changeSummary": "Initial draft creation",
        "publishImmediately": False,  # DRAFT!
        "notifyUsers": True,
    }

    res_create = await async_client.post("/api/v1/admin/knowledge/schemes", json=save_payload, headers=admin_headers)
    assert res_create.status_code == 200
    assert res_create.json()["data"]["publicationStatus"] == "draft"

    try:
        # -------------------------------------------------------------
        # TEST A: Draft Exclusion
        # Query via text asking about unique token and scheme -> MUST NOT retrieve unpublished fact
        # -------------------------------------------------------------
        q_payload = {
            "text": f"What is the subsidy under Special Harit Krishi Drone Scheme {test_token}?",
            "language": "en",
        }
        resp_a = await async_client.post("/api/v1/pipeline/text-report", json=q_payload)
        assert resp_a.status_code == 200
        d_a = resp_a.json()["data"]
        # Confirm unpublished fact was not retrieved (returns uncertainty message, never draft fact)
        assert "no verified information was found matching" in (d_a["groundedAnswer"] or "")
        assert "85 percent" not in (d_a["groundedAnswer"] or "")

        # -------------------------------------------------------------
        # TEST B: Publish Propagation
        # Publish scheme -> Next query must retrieve immediately without backend restart
        # -------------------------------------------------------------
        res_pub = await async_client.post(f"/api/v1/admin/knowledge/schemes/{scheme_id}/publish", headers=admin_headers)
        assert res_pub.status_code == 200
        assert res_pub.json()["data"]["publicationStatus"] == "published"

        resp_b = await async_client.post("/api/v1/pipeline/text-report", json=q_payload)
        assert resp_b.status_code == 200
        d_b = resp_b.json()["data"]
        # Confirm published fact is now retrieved
        assert d_b["ragRetrievalPerformed"] is True
        assert len(d_b["retrievedDocumentIds"]) >= 1
        assert "85 percent" in (d_b["groundedAnswer"] or "")

        # -------------------------------------------------------------
        # TEST C: Edit Propagation
        # Edit fact to 95 percent subsidy and publish new version
        # -------------------------------------------------------------
        edit_payload = {**save_payload}
        edit_payload["summary"] = f"Updated grant of 95 percent special subsidy for drone purchase under token {test_token}."
        edit_payload["benefits"] = [{"title": "Drone Subsidy", "summary": f"95 percent special subsidy for drone purchase under {test_token}"}]
        edit_payload["changeSummary"] = "Updated subsidy rate to 95 percent"
        edit_payload["publishImmediately"] = True

        res_edit = await async_client.put(f"/api/v1/admin/knowledge/schemes/{scheme_id}", json=edit_payload, headers=admin_headers)
        assert res_edit.status_code == 200
        assert res_edit.json()["data"]["version"] >= 2

        resp_c = await async_client.post("/api/v1/pipeline/text-report", json=q_payload)
        assert resp_c.status_code == 200
        d_c = resp_c.json()["data"]
        # Confirm updated fact is retrieved and stale 85 percent chunk is replaced
        assert "95 percent" in (d_c["groundedAnswer"] or "")

        # -------------------------------------------------------------
        # TEST D: Unpublish Revocation
        # Revert scheme back to draft -> Must stop retrieving immediately
        # -------------------------------------------------------------
        res_unpub = await async_client.post(f"/api/v1/admin/knowledge/schemes/{scheme_id}/unpublish", headers=admin_headers)
        assert res_unpub.status_code == 200
        assert res_unpub.json()["data"]["publicationStatus"] == "draft"

        resp_d = await async_client.post("/api/v1/pipeline/text-report", json=q_payload)
        assert resp_d.status_code == 200
        d_d = resp_d.json()["data"]
        # Confirm revoked from citizen RAG
        assert "no verified information was found matching" in (d_d["groundedAnswer"] or "")
        assert "95 percent" not in (d_d["groundedAnswer"] or "")

    finally:
        # Cleanup temporary test records
        async with AsyncSessionLocal() as session:
            await session.execute(delete(RAGChunkRecord).where(RAGChunkRecord.document_id.like(f"%{scheme_id}%")))
            await session.execute(delete(RAGDocumentRecord).where(RAGDocumentRecord.external_id == scheme_id))
            await session.execute(delete(SchemeRecord).where(SchemeRecord.id == scheme_id))
            await session.execute(delete(SignalNotificationRecord).where(SignalNotificationRecord.related_scheme_id == scheme_id))
            await session.commit()


# =========================================================================
# 6. Notification Consent & Duplicate Prevention
# =========================================================================

@pytest.mark.asyncio
async def test_notification_consent_and_compact_hindi_title(async_client: AsyncClient):
    """Verify consented users receive compact Hindi title notification and duplicates are prevented."""
    user_id = f"test-user-notif-{uuid.uuid4().hex[:6]}"

    async with AsyncSessionLocal() as session:
        # Create test user with notification consent
        user = UserRecord(id=user_id, email=f"{user_id}@example.com")
        profile = UserProfileRecord(
            user_id=user_id,
            display_name="Test Citizen",
            preferred_language="hi",
            notification_preferences={"allowSchemeUpdates": True, "preferredLanguage": "hi"},
            demographics={"state": "Uttar Pradesh", "occupation": "farmer"},
            consent={"hasConsentedToEligibilityMatching": True},
        )
        session.add(user)
        session.add(profile)
        await session.commit()

    try:
        # Submit report with userId
        payload = {
            "text": "मैं उत्तर प्रदेश का एक छोटा किसान हूँ और मुझे ट्रैक्टर सब्सिडी चाहिए।",
            "userId": user_id,
            "language": "hi",
        }
        res = await async_client.post("/api/v1/pipeline/text-report", json=payload)
        assert res.status_code == 200
        data = res.json()["data"]

        assert data["notificationStatus"] in ("created", "skipped_duplicate")

        # Verify notification record in database
        async with AsyncSessionLocal() as session:
            stmt = select(SignalNotificationRecord).where(SignalNotificationRecord.user_id == user_id)
            n_res = await session.execute(stmt)
            notifications = n_res.scalars().all()
            assert len(notifications) >= 1
            top_n = notifications[0]
            # Compact title format check: 'योजना: [योजना नाम]'
            assert top_n.title.startswith("योजना: ")
            assert top_n.delivery_status == "delivered"
    finally:
        async with AsyncSessionLocal() as session:
            await session.execute(delete(SignalNotificationRecord).where(SignalNotificationRecord.user_id == user_id))
            await session.execute(delete(UserProfileRecord).where(UserProfileRecord.user_id == user_id))
            await session.execute(delete(UserRecord).where(UserRecord.id == user_id))
            await session.commit()


# =========================================================================
# 7. Government-Site Isolation Check
# =========================================================================

def test_government_site_isolation_code_audit():
    """Verify active RAG ingestion pipeline does NOT invoke external government adapters."""
    from app.services.rag.pipeline import IngestionPipeline
    pipeline = IngestionPipeline()
    # Default adapter must strictly be OurKnowledgeAdapter
    assert len(pipeline.adapters) == 1
    assert pipeline.adapters[0].source_name == "our_knowledge_store"
    assert "localhost" in pipeline.adapters[0].base_url
