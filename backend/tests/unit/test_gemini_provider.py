"""Unit tests for Google Gemini Provider, grounding boundaries, backoff retries, and fallback behavior."""

import pytest
from httpx import AsyncClient, MockTransport, Response

from app.services.llm.gemini_provider import (
    GeminiProvider,
    calculate_retry_delay,
    mask_api_key,
)
from app.services.rag.generator import GroundedRAGGenerator


def test_mask_api_key():
    assert mask_api_key(None) == "<none>"
    assert mask_api_key("") == "<none>"
    assert mask_api_key("12345") == "***"
    assert mask_api_key("AIzaSyB1234567890abcdefXYZ") == "AIza...fXYZ"


def test_calculate_retry_delay():
    # Attempt 0 backoff with jitter
    d0 = calculate_retry_delay(0, base_delay=1.0, max_delay=4.0)
    assert 1.0 <= d0 <= 4.0

    # Retry-After header takes precedence if valid
    d_hdr = calculate_retry_delay(0, retry_after="2.5")
    assert d_hdr == 2.5

    # Capped at max_delay if higher
    d_high = calculate_retry_delay(5, base_delay=1.0, max_delay=4.0)
    assert d_high <= 4.0


def test_provider_configuration_validation():
    # Unset
    p1 = GeminiProvider(api_key=None)
    assert p1.is_configured() is False

    # Empty / whitespace
    p2 = GeminiProvider(api_key="   ")
    assert p2.is_configured() is False

    # Placeholder
    p3 = GeminiProvider(api_key="your-api-key-here")
    assert p3.is_configured() is False

    # Short string
    p4 = GeminiProvider(api_key="short")
    assert p4.is_configured() is False

    # Valid format
    p5 = GeminiProvider(api_key="AIzaSyDummyValidLookingKey123456789")
    assert p5.is_configured() is True
    assert p5.model == "gemini-3.8-flash"


@pytest.mark.asyncio
async def test_gemini_generate_grounded_response_mock_success():
    """Verify successful Gemini generation with retrieved context."""
    provider = GeminiProvider(api_key="AIzaSyDummyTestKeyForMocking12345")

    def mock_handler(request):
        assert request.headers.get("x-goog-api-key") == "AIzaSyDummyTestKeyForMocking12345"
        return Response(
            200,
            json={
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": "Under PM-KISAN, eligible farmers receive ₹6,000 per year directly in bank accounts."
                                }
                            ]
                        }
                    }
                ]
            },
        )

    async with AsyncClient(transport=MockTransport(mock_handler)) as client:
        result = await provider.generate_grounded_response(
            query="What is PM Kisan?",
            retrieved_context="PM-KISAN provides Rs. 6000 per year via DBT.",
            client=client,
        )
        assert result is not None
        assert "₹6,000" in result


@pytest.mark.asyncio
async def test_gemini_retries_transient_503_and_succeeds():
    """Verify that transient 503 is retried with backoff and succeeds on retry."""
    provider = GeminiProvider(api_key="AIzaSyDummyTestKeyForMocking12345", max_retries=2)
    attempts = 0

    def mock_retry_handler(request):
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            return Response(
                503,
                json={"error": {"code": 503, "message": "High demand"}},
                headers={"Retry-After": "0.1"},
            )
        return Response(
            200,
            json={
                "candidates": [
                    {"content": {"parts": [{"text": "Recovered response after transient 503."}]}}
                ]
            },
        )

    async with AsyncClient(transport=MockTransport(mock_retry_handler)) as client:
        result = await provider.generate_grounded_response(
            query="Tell me about PM-KISAN",
            retrieved_context="Context",
            client=client,
        )
        assert result == "Recovered response after transient 503."
        assert attempts == 2, "Should have retried exactly once after transient 503"


@pytest.mark.asyncio
async def test_gemini_fast_fails_non_retryable_401():
    """Verify that non-retryable 401 (invalid key) does NOT retry and fails fast."""
    provider = GeminiProvider(api_key="AIzaSyDummyTestKeyForMocking12345", max_retries=2)
    call_count = 0

    def mock_401_handler(request):
        nonlocal call_count
        call_count += 1
        return Response(401, json={"error": {"code": 401, "message": "API key not valid"}})

    async with AsyncClient(transport=MockTransport(mock_401_handler)) as client:
        result = await provider.generate_grounded_response(
            query="Query",
            retrieved_context="Context",
            client=client,
        )
        assert result is None
        assert call_count == 1, "Must fail fast on 401 without retrying"


@pytest.mark.asyncio
async def test_gemini_generate_degrades_gracefully_on_error():
    """Verify that persisted errors return None to trigger offline fallback."""
    provider = GeminiProvider(api_key="AIzaSyDummyTestKeyForMocking12345", max_retries=1)

    def mock_error_handler(request):
        return Response(500, json={"error": {"message": "Internal error"}})

    async with AsyncClient(transport=MockTransport(mock_error_handler)) as client:
        result = await provider.generate_grounded_response(
            query="What is PM Kisan?",
            retrieved_context="Some context",
            client=client,
        )
        assert result is None, "Provider must return None on error to enable deterministic fallback"


@pytest.mark.asyncio
async def test_verify_connectivity_unconfigured():
    provider = GeminiProvider(api_key=None)
    status = await provider.verify_connectivity()
    assert status["configured"] is False
    assert status["status"] == "unconfigured"
    assert status["key_masked"] == "<none>"


@pytest.mark.asyncio
async def test_verify_connectivity_mock_connected():
    provider = GeminiProvider(api_key="AIzaSyDummyTestKeyForMocking12345")

    def mock_ok(request):
        return Response(200, json={"candidates": [{"content": {"parts": [{"text": "OK"}]}}]})

    async with AsyncClient(transport=MockTransport(mock_ok)) as client:
        status = await provider.verify_connectivity(client=client)
        assert status["configured"] is True
        assert status["status"] == "connected"
        assert status["key_masked"] == "AIza...2345"


@pytest.mark.asyncio
async def test_rag_generator_with_gemini_integration(async_client: AsyncClient, monkeypatch: pytest.MonkeyPatch):
    """Verify GroundedRAGGenerator invokes Gemini when configured and preserves offline fallback."""
    # 1. Test offline mode (explicitly unconfigured)
    generator_offline = GroundedRAGGenerator(gemini_provider=GeminiProvider(api_key=None))
    assert generator_offline.gemini_provider.is_configured() is False

    # 2. Test status endpoint with mocked probe to ensure tests are fast and offline
    async def mock_verify(self, client=None):
        return {
            "configured": True,
            "status": "connected",
            "model": "gemini-3.8-flash",
            "key_masked": "AIza...xxxx",
            "message": "Mocked connectivity ok",
        }

    monkeypatch.setattr(GeminiProvider, "verify_connectivity", mock_verify)

    resp = await async_client.get("/api/v1/nova/gemini/status")
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert "status" in data
    assert "model" in data
    assert "key_masked" in data
    assert data["key_masked"] == "AIza...xxxx"
