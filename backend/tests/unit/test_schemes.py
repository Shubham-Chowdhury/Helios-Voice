"""Contract and Unit Tests for Discover / Schemes APIs."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_list_schemes_default_pagination(async_client: AsyncClient):
    response = await async_client.get("/api/v1/schemes")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["error"] is None

    paginated = payload["data"]
    assert "items" in paginated
    assert len(paginated["items"]) >= 1
    assert paginated["page"] == 1
    assert paginated["pageSize"] == 10
    assert paginated["total"] >= 9
    assert "hasNext" in paginated
    assert "hasPrev" in paginated

    # Verify YojnaScheme shape on first item
    first = paginated["items"][0]
    for key in ["id", "slug", "title", "tagline", "summary", "category", "jurisdiction", "benefits", "eligibilityRules", "requiredDocuments", "officialSource"]:
        assert key in first, f"Missing key {key} in YojnaScheme response"


@pytest.mark.asyncio
async def test_list_schemes_filtered_by_category(async_client: AsyncClient):
    response = await async_client.get("/api/v1/schemes?category=agriculture")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    for item in payload["data"]["items"]:
        assert item["category"] == "agriculture"


@pytest.mark.asyncio
async def test_list_schemes_filtered_by_state(async_client: AsyncClient):
    response = await async_client.get("/api/v1/schemes?state=Madhya Pradesh")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    for item in payload["data"]["items"]:
        assert item["state"] in ["Madhya Pradesh", "All India", None]


@pytest.mark.asyncio
async def test_get_scheme_by_id_success(async_client: AsyncClient):
    response = await async_client.get("/api/v1/schemes/scheme-pm-kisan-001")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["id"] == "scheme-pm-kisan-001"
    assert "PM-KISAN" in payload["data"]["title"]
    assert payload["data"]["category"] == "agriculture"


@pytest.mark.asyncio
async def test_get_scheme_by_id_not_found(async_client: AsyncClient):
    response = await async_client.get("/api/v1/schemes/non-existent-scheme-999")
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "SCHEME_NOT_FOUND"


@pytest.mark.asyncio
async def test_get_scheme_by_slug_success(async_client: AsyncClient):
    response = await async_client.get("/api/v1/schemes/slug/pm-kisan-samman-nidhi")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["slug"] == "pm-kisan-samman-nidhi"


@pytest.mark.asyncio
async def test_get_scheme_by_slug_not_found(async_client: AsyncClient):
    response = await async_client.get("/api/v1/schemes/slug/non-existent-slug")
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "SCHEME_NOT_FOUND"


@pytest.mark.asyncio
async def test_search_schemes(async_client: AsyncClient):
    response = await async_client.get("/api/v1/schemes/search?q=kisan")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert isinstance(payload["data"], list)
    assert len(payload["data"]) >= 1
    assert any("kisan" in s["title"].lower() or "kisan" in s["summary"].lower() for s in payload["data"])
