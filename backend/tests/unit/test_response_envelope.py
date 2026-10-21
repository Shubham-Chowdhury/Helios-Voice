"""Unit tests for ApiResponse error wrapping and validation."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_404_not_found_envelope(async_client: AsyncClient):
    response = await async_client.get("/api/v1/non-existent-route")
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["data"] is None
    assert payload["error"]["code"] == "NOT_FOUND"
    assert payload["error"]["status"] == 404
    assert payload["error"]["path"] == "/api/v1/non-existent-route"
    assert "requestId" in payload["meta"]


@pytest.mark.asyncio
async def test_custom_helios_exception(async_client: AsyncClient):
    from app.core.errors import NotFoundException
    from app.main import app

    @app.get("/api/v1/test-error")
    async def trigger_custom_error():
        raise NotFoundException(code="CUSTOM_NOT_FOUND", message="Custom resource was missing")

    response = await async_client.get("/api/v1/test-error")
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "CUSTOM_NOT_FOUND"
    assert payload["error"]["message"] == "Custom resource was missing"
