"""Unit and Acceptance Tests for Curated 50+ Scheme Catalog."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_curated_catalog_target_count_and_provenance(async_client: AsyncClient):
    """Verify that scheme catalog contains at least 50 verifiable government schemes."""
    response = await async_client.get("/api/v1/schemes?page_size=100")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    data = payload["data"]
    items = data["items"]

    # Must satisfy Section 6 requirement: minimum 50 documented schemes
    assert len(items) >= 50, f"Expected at least 50 schemes, found {len(items)}"

    # Check required categories coverage
    categories = {s["category"].lower() for s in items}
    required_domains = {
        "agriculture",
        "healthcare",
        "housing",
        "education",
        "business",
        "employment",
        "pensions",
        "disability",
    }
    for domain in required_domains:
        assert any(domain in c for c in categories), f"Missing domain {domain} in catalog"

    # Verify provenance: every scheme must have official portal URL
    for s in items:
        source = s.get("officialSource") or {}
        portal_url = source.get("officialPortalUrl") or ""
        assert portal_url.startswith("http"), f"Scheme {s['id']} missing valid portal URL: {portal_url}"
        assert len(s["benefits"]) > 0, f"Scheme {s['id']} missing benefits"
        assert len(s["requiredDocuments"]) > 0, f"Scheme {s['id']} missing required documents"


@pytest.mark.asyncio
async def test_curated_catalog_search_across_domains(async_client: AsyncClient):
    """Verify search returns authentic schemes for agriculture, scholarship, and healthcare."""
    # 1. Farmer search
    resp_kisan = await async_client.get("/api/v1/schemes/search?q=kisan")
    assert resp_kisan.status_code == 200
    results_kisan = resp_kisan.json()["data"]
    assert len(results_kisan) >= 1
    assert any("kisan" in s["title"].lower() for s in results_kisan)

    # 2. Scholarship search
    resp_scholar = await async_client.get("/api/v1/schemes/search?q=scholarship")
    assert resp_scholar.status_code == 200
    results_scholar = resp_scholar.json()["data"]
    assert len(results_scholar) >= 1

    # 3. Ayushman / Health search
    resp_health = await async_client.get("/api/v1/schemes/search?q=ayushman")
    assert resp_health.status_code == 200
    results_health = resp_health.json()["data"]
    assert len(results_health) >= 1
