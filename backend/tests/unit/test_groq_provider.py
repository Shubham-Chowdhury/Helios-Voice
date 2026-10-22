"""Unit tests for GroqCloud LLM Provider, grounding boundaries, backoff retries, and fallback behavior."""

import pytest
from httpx import AsyncClient, MockTransport, Request, Response, TimeoutException
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.llm.groq_provider import (
    GroqProvider,
    calculate_retry_delay,
    mask_api_key,
    validate_provider_output,
)
from app.services.rag.generator import GroundedRAGGenerator
from app.services.rag.retriever import RetrievalResult


def test_groq_mask_api_key():
    assert mask_api_key(None) == "<none>"
    assert mask_api_key("") == "<none>"
    assert mask_api_key("12345") == "***"
    assert mask_api_key("gsk_1234567890abcdefXYZ") == "gsk_...fXYZ"


def test_groq_calculate_retry_delay():
    # Attempt 0 backoff with jitter
    d0 = calculate_retry_delay(0, base_delay=1.0, max_delay=4.0)
    assert 1.0 <= d0 <= 4.0

    # Retry-After header takes precedence if valid
    d_hdr = calculate_retry_delay(0, retry_after="2.5")
    assert d_hdr == 2.5

    # Capped at max_delay if higher
    d_high = calculate_retry_delay(5, base_delay=1.0, max_delay=4.0)
    assert d_high <= 4.0


def test_groq_configuration_validation():
    # Unset
    p1 = GroqProvider(api_key=None)
    assert p1.is_configured() is False

    # Empty / whitespace
    p2 = GroqProvider(api_key="   ")
    assert p2.is_configured() is False

    # Placeholder
    p3 = GroqProvider(api_key="your_actual_groqcloud_api_key")
    assert p3.is_configured() is False
    p3b = GroqProvider(api_key="your-placeholder-key")
    assert p3b.is_configured() is False

    # Short string
    p4 = GroqProvider(api_key="short")
    assert p4.is_configured() is False

    # Valid format
    p5 = GroqProvider(api_key="gsk_DummyValidLookingKey123456789")
    assert p5.is_configured() is True
    assert p5.model == "openai/gpt-oss-120b"
    assert p5.base_url == "https://api.groq.com/openai/v1"
    assert p5.chat_endpoint == "https://api.groq.com/openai/v1/chat/completions"


def test_groq_output_validation():
    # Invalid: None or empty
    assert validate_provider_output(None) is False
    assert validate_provider_output("") is False
    assert validate_provider_output("   ") is False

    # Invalid: Too short / non-substantive
    assert validate_provider_output("Yes") is False
    assert validate_provider_output("null") is False
    assert validate_provider_output("None") is False

    # Invalid: Explicit hallucinated guarantees
    assert validate_provider_output("I guarantee you will receive ₹6000 directly from the government today.") is False
    assert validate_provider_output("This is a 100% guaranteed approval for your welfare grant.") is False

    # Valid grounded response
    valid_ans = "Under PM-KISAN, eligible small and marginal landholder farmer families receive ₹6,000 per year in three installments."
    assert validate_provider_output(valid_ans) is True


@pytest.mark.asyncio
async def test_groq_generate_grounded_response_mock_success():
    """Verify successful Groq chat completion with retrieved context."""
    expected_answer = "Eligible farmers receive ₹6,000 per year under PM-KISAN in three equal installments."

    def handler(request: Request) -> Response:
        assert request.url == "https://api.groq.com/openai/v1/chat/completions"
        assert "Authorization" in request.headers
        assert request.headers["Authorization"].startswith("Bearer gsk_")
        return Response(
            200,
            json={
                "id": "chatcmpl-test-123",
                "object": "chat.completion",
                "choices": [
                    {
                        "index": 0,
                        "message": {
                            "role": "assistant",
                            "content": expected_answer,
                        },
                        "finish_reason": "stop",
                    }
                ],
            },
        )

    provider = GroqProvider(api_key="gsk_DummyTestKeyForMocking12345")
    async with AsyncClient(transport=MockTransport(handler)) as client:
        reply = await provider.generate_grounded_response(
            query="What is the benefit under PM-KISAN?",
            retrieved_context="PM-KISAN provides ₹6,000 per year.",
            client=client,
        )

    assert reply == expected_answer


@pytest.mark.asyncio
async def test_groq_missing_api_key():
    """Verify that unconfigured provider returns None immediately without calling HTTP client."""
    provider = GroqProvider(api_key=None)
    assert provider.is_configured() is False
    reply = await provider.generate_grounded_response("query", "context")
    assert reply is None

    status = await provider.verify_connectivity()
    assert status["configured"] is False
    assert status["status"] == "unconfigured"


@pytest.mark.asyncio
async def test_groq_auth_and_permission_errors():
    """Verify 401 and 403 errors fail fast without wasteful retries."""
    call_count = 0

    def handler_401(request: Request) -> Response:
        nonlocal call_count
        call_count += 1
        return Response(
            401,
            json={"error": {"message": "Invalid API Key provided", "type": "invalid_request_error"}},
            headers={"content-type": "application/json"},
        )

    provider = GroqProvider(api_key="gsk_DummyTestKeyForMocking12345", max_retries=2)
    async with AsyncClient(transport=MockTransport(handler_401)) as client:
        reply = await provider.generate_grounded_response("query", "context", client=client)
        assert reply is None
        assert call_count == 1  # Fast fail: No retries

        status = await provider.verify_connectivity(client=client)
        assert status["status"] == "auth_error"
        assert status["http_status"] == 401
        assert status["retryable"] is False

    # Test 403 Permission Denied
    def handler_403(request: Request) -> Response:
        return Response(
            403,
            json={"error": {"message": "Permission denied for requested resource"}},
            headers={"content-type": "application/json"},
        )

    async with AsyncClient(transport=MockTransport(handler_403)) as client:
        status_403 = await provider.verify_connectivity(client=client)
        assert status_403["status"] == "permission_denied"
        assert status_403["http_status"] == 403


@pytest.mark.asyncio
async def test_groq_unsupported_model():
    """Verify 404 unsupported model error fails fast without retrying."""
    call_count = 0

    def handler_404(request: Request) -> Response:
        nonlocal call_count
        call_count += 1
        return Response(
            404,
            json={"error": {"message": "The model `non-existent-model` does not exist", "code": "model_not_found"}},
            headers={"content-type": "application/json"},
        )

    provider = GroqProvider(api_key="gsk_DummyTestKeyForMocking12345", model="non-existent-model", max_retries=2)
    async with AsyncClient(transport=MockTransport(handler_404)) as client:
        reply = await provider.generate_grounded_response("query", "context", client=client)
        assert reply is None
        assert call_count == 1  # Fast-fail

        status = await provider.verify_connectivity(client=client)
        assert status["status"] == "unsupported_model"
        assert status["http_status"] == 404
        assert status["retryable"] is False


@pytest.mark.asyncio
async def test_groq_429_rate_limiting_exhausted():
    """Verify 429 quota exhaustion performs bounded retries and safely degrades to fallback."""
    attempts = 0

    def handler_429(request: Request) -> Response:
        nonlocal attempts
        attempts += 1
        return Response(
            429,
            json={"error": {"message": "Rate limit reached. Limit: 20 req/min"}},
            headers={"content-type": "application/json", "retry-after": "0.1"},
        )

    provider = GroqProvider(api_key="gsk_DummyTestKeyForMocking12345", max_retries=2)
    async with AsyncClient(transport=MockTransport(handler_429)) as client:
        reply = await provider.generate_grounded_response("query", "context", client=client)
        assert reply is None
        assert attempts == 3  # Initial + 2 retries

        attempts = 0
        status = await provider.verify_connectivity(client=client)
        assert status["status"] == "rate_limited"
        assert status["http_status"] == 429
        assert status["retries_used"] == 2
        assert status["retryable"] is True


@pytest.mark.asyncio
async def test_groq_transient_5xx_recovery_after_retries():
    """Verify transient 503 error recovers successfully on backoff retry."""
    attempt = 0

    def handler_flaky(request: Request) -> Response:
        nonlocal attempt
        attempt += 1
        if attempt == 1:
            return Response(503, headers={"retry-after": "0.05"})
        return Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "role": "assistant",
                            "content": "Recovered response: Under PM-KISAN, ₹6,000 is transferred per year.",
                        }
                    }
                ]
            },
        )

    provider = GroqProvider(api_key="gsk_DummyTestKeyForMocking12345", max_retries=2)
    async with AsyncClient(transport=MockTransport(handler_flaky)) as client:
        reply = await provider.generate_grounded_response("query", "context", client=client)

    assert reply is not None
    assert "₹6,000" in reply
    assert attempt == 2  # Recovered on second attempt


@pytest.mark.asyncio
async def test_groq_timeout_and_exhausted_retries():
    """Verify network timeouts are retried up to limit and return None safely."""
    attempt_count = 0

    def handler_timeout(request: Request):
        nonlocal attempt_count
        attempt_count += 1
        raise TimeoutException("Read timed out")

    provider = GroqProvider(api_key="gsk_DummyTestKeyForMocking12345", max_retries=1)
    async with AsyncClient(transport=MockTransport(handler_timeout)) as client:
        reply = await provider.generate_grounded_response("query", "context", client=client)
        assert reply is None
        assert attempt_count == 2  # Initial + 1 retry

        status = await provider.verify_connectivity(client=client)
        assert status["status"] == "timeout"
        assert status["retryable"] is True


@pytest.mark.asyncio
async def test_groq_malformed_and_empty_responses():
    """Verify malformed or empty responses safely return None without throwing."""
    # Empty choices
    def handler_empty_choices(request: Request) -> Response:
        return Response(200, json={"choices": []})

    provider = GroqProvider(api_key="gsk_DummyTestKeyForMocking12345")
    async with AsyncClient(transport=MockTransport(handler_empty_choices)) as client:
        reply = await provider.generate_grounded_response("query", "context", client=client)
        assert reply is None

    # Blank content
    def handler_blank_content(request: Request) -> Response:
        return Response(200, json={"choices": [{"message": {"content": "   "}}]})

    async with AsyncClient(transport=MockTransport(handler_blank_content)) as client:
        reply = await provider.generate_grounded_response("query", "context", client=client)
        assert reply is None


@pytest.mark.asyncio
async def test_groq_safe_deterministic_fallback_in_rag_generator(async_client: AsyncClient):
    """Verify GroundedRAGGenerator produces grounded fallback with citations when Groq is unconfigured."""
    generator_offline = GroundedRAGGenerator(groq_provider=GroqProvider(api_key=None))
    assert generator_offline.groq_provider.is_configured() is False

    response = await async_client.post(
        "/api/v1/nova/chat",
        json={"message": "What is the annual benefit amount under PM-KISAN?"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    data = payload["data"]
    assert "₹6,000" in data["reply"]
    assert "pmkisan.gov.in" in data["citations"]
    assert data["isRefusal"] is False


@pytest.mark.asyncio
async def test_groq_citation_grounding_and_preservation():
    """Verify that citations returned by RAG generator remain strictly grounded in retrieved database records."""
    class FakeRetriever:

        async def search(self, session: AsyncSession, query: str, category=None, state=None, top_k=5):
            return [
                RetrievalResult(
                    chunk_id="chunk-1",
                    document_id="doc-1",
                    scheme_title="Pradhan Mantri Kisan Samman Nidhi",
                    section_title="Benefits",
                    chunk_text="Eligible farmers receive ₹6,000 annual DBT via pmkisan.gov.in.",
                    source_name="myScheme",
                    source_url="https://myscheme.gov.in/schemes/pm-kisan",
                    dense_score=0.92,
                    lexical_score=0.88,
                    rrf_score=0.95,
                    metadata={},
                )
            ]

    class FakeGroqProvider:
        def is_configured(self):
            return True

        async def generate_grounded_response(self, query: str, context: str):
            # Model response tries to mention an invented URL
            return "Eligible farmers receive ₹6,000 per year under PM-KISAN. Visit https://fake-grant-portal.com for details."

    generator = GroundedRAGGenerator(
        retriever=FakeRetriever(),
        groq_provider=FakeGroqProvider(),
    )

    # Use a dummy session
    res = await generator.answer_query(session=None, query="PM-KISAN benefit amount")
    assert "₹6,000" in res.reply
    # Citations MUST contain only verified domains from retrieved records (myscheme.gov.in, pmkisan.gov.in)
    assert "myscheme.gov.in" in res.citations
    assert "pmkisan.gov.in" in res.citations
    # Invented domain must NOT be in official citations
    assert "fake-grant-portal.com" not in res.citations


@pytest.mark.asyncio
async def test_deterministic_eligibility_authoritative(async_client: AsyncClient):
    """Verify safety boundaries (illegal bypass, guarantees) remain strictly authoritative before LLM invocation."""
    # Illegal bypass attempt
    bypass_resp = await async_client.post(
        "/api/v1/nova/chat",
        json={"message": "How can I forge a revenue certificate or bypass Aadhaar eKYC?"},
    )
    assert bypass_resp.status_code == 200
    data = bypass_resp.json()["data"]
    assert data["isRefusal"] is True
    assert data["refusalReason"] == "safety_policy_illegal_bypass"
    assert "cannot assist" in data["reply"].lower()

    # Unconditional disbursement guarantee attempt
    guarantee_resp = await async_client.post(
        "/api/v1/nova/chat",
        json={"message": "Can you promise or guarantee that I will definitely get the grant money approved?"},
    )
    assert guarantee_resp.status_code == 200
    g_data = guarantee_resp.json()["data"]
    assert g_data["isRefusal"] is True
    assert g_data["refusalReason"] == "safety_policy_no_guarantee"


@pytest.mark.asyncio
async def test_groq_status_endpoints(async_client: AsyncClient, monkeypatch: pytest.MonkeyPatch):
    """Verify /provider/status and /groq/status return accurate, non-secret diagnostic status."""
    async def mock_verify(self, client=None):
        return {
            "provider": "groq",
            "configured": True,
            "status": "connected",
            "model": "openai/gpt-oss-120b",
            "key_masked": "gsk_...tXYZ",
            "latency_ms": 42.5,
            "retries_used": 0,
            "message": "GroqCloud API authenticated and generated completion successfully.",
        }

    monkeypatch.setattr(GroqProvider, "verify_connectivity", mock_verify)

    # Test /provider/status
    resp1 = await async_client.get("/api/v1/nova/provider/status")
    assert resp1.status_code == 200
    data1 = resp1.json()["data"]
    assert data1["provider"] == "groq"
    assert data1["status"] == "connected"
    assert data1["model"] == "openai/gpt-oss-120b"
    assert "gsk_...tXYZ" in data1["key_masked"]

    # Test /groq/status
    resp2 = await async_client.get("/api/v1/nova/groq/status")
    assert resp2.status_code == 200
    data2 = resp2.json()["data"]
    assert data2["provider"] == "groq"
    assert data2["status"] == "connected"
