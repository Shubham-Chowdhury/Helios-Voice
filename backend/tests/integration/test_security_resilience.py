"""Security, Resilience, and Threat Defense Integration Tests."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_security_headers_present(async_client: AsyncClient):
    """Verify OWASP recommended security headers are attached to API responses."""
    response = await async_client.get("/api/v1/health/live")
    assert response.status_code == 200
    assert response.headers.get("X-Content-Type-Options") == "nosniff"
    assert response.headers.get("X-Frame-Options") == "DENY"
    assert response.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "X-Process-Time-Ms" in response.headers


@pytest.mark.asyncio
async def test_request_id_tracing_preserved(async_client: AsyncClient):
    """Verify incoming X-Request-ID is preserved in downstream responses for observability."""
    trace_id = "trace-req-sec-998877"
    response = await async_client.get(
        "/api/v1/health/live",
        headers={"X-Request-ID": trace_id},
    )
    assert response.status_code == 200
    assert response.headers.get("X-Request-ID") == trace_id


@pytest.mark.asyncio
async def test_sqli_attack_resilience(async_client: AsyncClient):
    """Verify SQL injection payloads in search queries do not cause syntax errors or data dumps."""
    sqli_payload = "' OR 1=1; DROP TABLE schemes; --"
    response = await async_client.get(f"/api/v1/schemes/search?q={sqli_payload}")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    # Should safely return 0 results or filtered matches without database corruption
    assert isinstance(payload["data"], list)

    # Verify schemes table still intact
    list_resp = await async_client.get("/api/v1/schemes")
    assert list_resp.status_code == 200
    assert len(list_resp.json()["data"]) > 0


@pytest.mark.asyncio
async def test_path_traversal_resilience(async_client: AsyncClient):
    """Verify path traversal patterns in slug/id parameters are rejected or cleanly handled."""
    traversal_id = "../../../../etc/passwd"
    response = await async_client.get(f"/api/v1/schemes/{traversal_id}")
    assert response.status_code in [404, 400]
    payload = response.json()
    assert payload["success"] is False


@pytest.mark.asyncio
async def test_unhandled_exception_envelope_no_traceback_leak(async_client: AsyncClient):
    """Verify 404 or unhandled errors strictly conform to ApiResponse envelope without leaking python frames."""
    response = await async_client.get("/api/v1/non-existent-endpoint-deadbeef")
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["data"] is None
    assert "code" in payload["error"]
    assert "message" in payload["error"]
    assert "Traceback" not in str(payload)
    assert "File " not in str(payload)
