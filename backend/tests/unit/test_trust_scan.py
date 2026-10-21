"""Unit and Security Tests for TrustScan Verification and SSRF Protection."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_verify_official_government_portal(async_client: AsyncClient):
    """Verify an authentic government portal under .gov.in namespace."""
    response = await async_client.post(
        "/api/v1/trust-scan/verify",
        json={"target": "https://pmkisan.gov.in"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    report = payload["data"]
    assert report["overallState"] == "officially_confirmed"
    assert report["safetyScore"] >= 90.0
    assert len(report["evidence"]) >= 1


@pytest.mark.asyncio
async def test_verify_fraudulent_solicitation_claim(async_client: AsyncClient):
    """Verify fraudulent claim soliciting registration fees and link shortener."""
    response = await async_client.post(
        "/api/v1/trust-scan/verify",
        json={"target": "Free tractor distributed under PM Yojna - pay registration fee and click bit.ly/claim"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    report = payload["data"]
    assert report["overallState"] == "confirmed_fraudulent"
    assert report["safetyScore"] <= 20.0
    assert len(report["conflicts"]) >= 1


@pytest.mark.asyncio
async def test_verify_unable_to_verify_inconclusive(async_client: AsyncClient):
    """Verify novel/unindexed query yields honest 'unable_to_verify' state without falsely calling it fraud."""
    response = await async_client.post(
        "/api/v1/trust-scan/verify",
        json={"target": "Some novel unannounced village development initiative"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    report = payload["data"]
    assert report["overallState"] == "unable_to_verify"
    assert report["safetyScore"] == 50.0
    assert len(report["unknowns"]) >= 1


@pytest.mark.asyncio
async def test_ssrf_blocks_localhost_loopback(async_client: AsyncClient):
    """Security test: Loopback addresses must be blocked immediately."""
    response = await async_client.post(
        "/api/v1/trust-scan/verify",
        json={"target": "http://127.0.0.1:8000/internal-admin"},
    )
    assert response.status_code == 400
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "SSRF_BLOCKED"


@pytest.mark.asyncio
async def test_ssrf_blocks_private_rfc1918(async_client: AsyncClient):
    """Security test: Private RFC 1918 subnet IPs must be rejected."""
    response = await async_client.post(
        "/api/v1/trust-scan/verify",
        json={"target": "http://192.168.1.50/setup"},
    )
    assert response.status_code == 400
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "SSRF_BLOCKED"


@pytest.mark.asyncio
async def test_ssrf_blocks_cloud_metadata(async_client: AsyncClient):
    """Security test: AWS/GCP cloud metadata IP must be blocked."""
    response = await async_client.post(
        "/api/v1/trust-scan/verify",
        json={"target": "http://169.254.169.254/latest/meta-data/"},
    )
    assert response.status_code == 400
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "SSRF_BLOCKED"


@pytest.mark.asyncio
async def test_ssrf_blocks_invalid_schemes(async_client: AsyncClient):
    """Security test: file:// and non-http schemes must be rejected."""
    response = await async_client.post(
        "/api/v1/trust-scan/verify",
        json={"target": "file:///etc/passwd"},
    )
    assert response.status_code == 400
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "SSRF_BLOCKED"


@pytest.mark.asyncio
async def test_get_report_by_id(async_client: AsyncClient):
    """Verify retrieving existing seeded verification report."""
    response = await async_client.get("/api/v1/trust-scan/reports/report-ts-001")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["id"] == "report-ts-001"


@pytest.mark.asyncio
async def test_get_report_not_found(async_client: AsyncClient):
    response = await async_client.get("/api/v1/trust-scan/reports/non-existent-report-999")
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "REPORT_NOT_FOUND"


@pytest.mark.asyncio
async def test_list_recent_reports(async_client: AsyncClient):
    response = await async_client.get("/api/v1/trust-scan/recent")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert isinstance(payload["data"], list)
    assert len(payload["data"]) >= 1
