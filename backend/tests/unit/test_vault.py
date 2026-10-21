"""Unit and Privacy Tests for Document Vault APIs."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_list_user_documents(async_client: AsyncClient):
    response = await async_client.get("/api/v1/vault/documents?user_id=user-synth-001")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert isinstance(payload["data"], list)
    assert len(payload["data"]) >= 1
    for doc in payload["data"]:
        assert doc["userId"] == "user-synth-001"
        assert "uploadState" in doc
        assert "verificationState" in doc


@pytest.mark.asyncio
async def test_get_document_by_id(async_client: AsyncClient):
    response = await async_client.get("/api/v1/vault/documents/doc-synth-001")
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["id"] == "doc-synth-001"
    assert payload["data"]["category"] == "income_certificate"


@pytest.mark.asyncio
async def test_upload_document_metadata(async_client: AsyncClient):
    metadata = {
        "userId": "user-synth-001",
        "fileName": "income_certificate_2026.pdf",
        "fileSizeBytes": 204800,
        "mimeType": "application/pdf",
        "category": "income_certificate",
        "customLabel": "Tehsildar Income Proof",
    }
    response = await async_client.post("/api/v1/vault/documents/metadata", json=metadata)
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    created = payload["data"]
    assert created["fileName"] == "income_certificate_2026.pdf"
    assert created["uploadState"] == "uploaded"


@pytest.mark.asyncio
async def test_confirm_extracted_fields(async_client: AsyncClient):
    # Confirm field on seeded document doc-synth-001
    confirm_payload = {
        "fields": {
            "khasra_number": "142/3-confirmed",
        }
    }
    response = await async_client.post("/api/v1/vault/documents/doc-synth-001/confirm", json=confirm_payload)
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["userConfirmationState"] == "confirmed"


@pytest.mark.asyncio
async def test_idor_cross_user_document_access_forbidden(async_client: AsyncClient):
    """Negative test: Citizen B cannot list Citizen A's vault documents."""
    headers = {"X-User-ID": "user-synth-002"}
    response = await async_client.get("/api/v1/vault/documents?user_id=user-synth-001", headers=headers)
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_idor_cross_user_document_view_forbidden(async_client: AsyncClient):
    """Negative test: Citizen B cannot view Citizen A's document details."""
    headers = {"X-User-ID": "user-synth-002"}
    response = await async_client.get("/api/v1/vault/documents/doc-synth-001", headers=headers)
    assert response.status_code == 403
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_delete_document(async_client: AsyncClient):
    # Upload a temporary document and delete it
    meta = {
        "userId": "user-synth-001",
        "fileName": "temp_delete.pdf",
        "fileSizeBytes": 512,
        "mimeType": "application/pdf",
        "category": "other",
    }
    create_resp = await async_client.post("/api/v1/vault/documents/metadata", json=meta)
    doc_id = create_resp.json()["data"]["id"]

    del_resp = await async_client.delete(f"/api/v1/vault/documents/{doc_id}")
    assert del_resp.status_code == 200
    assert del_resp.json()["data"] is True

    # Re-fetch should return 404
    get_resp = await async_client.get(f"/api/v1/vault/documents/{doc_id}")
    assert get_resp.status_code == 404
