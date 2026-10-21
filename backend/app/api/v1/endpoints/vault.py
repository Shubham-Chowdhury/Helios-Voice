"""Document Vault API Endpoints (Vault feature)."""

import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundException
from app.core.response import ApiResponse
from app.core.security import enforce_owner_or_demo, get_authenticated_user_id
from app.db.session import get_db
from app.models.document import DocumentVaultRecord
from app.schemas.document import (
    ConfirmFieldsRequest,
    DocumentMetadataUpload,
    DocumentRecord,
    ExtractedFieldAttribute,
)

router = APIRouter()


def _to_doc_schema(record: DocumentVaultRecord) -> DocumentRecord:
    fields = [
        ExtractedFieldAttribute(**f) if isinstance(f, dict) else f
        for f in (record.extracted_fields or [])
    ]
    return DocumentRecord(
        id=record.id,
        userId=record.user_id,
        fileName=record.file_name,
        fileSizeBytes=record.file_size_bytes,
        mimeType=record.mime_type,
        category=record.category,
        customLabel=record.custom_label,
        uploadState=record.upload_state,
        extractionState=record.extraction_state,
        userConfirmationState=record.user_confirmation_state,
        verificationState=record.verification_state,
        extractedFields=fields,
        issuingAuthority=record.issuing_authority,
        issuedDate=record.issued_date.isoformat() if record.issued_date else None,
        expiryDate=record.expiry_date.isoformat() if record.expiry_date else None,
        certificateIdentifierMasked=record.certificate_identifier_masked,
        createdAt=record.created_at.isoformat(),
        updatedAt=record.updated_at.isoformat(),
        isSyntheticDocument=record.is_synthetic_document,
    )


@router.get("/vault/documents", response_model=ApiResponse[list[DocumentRecord]])
async def list_documents(
    request: Request,
    user_id: str = Query(..., description="Citizen ID"),
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[list[DocumentRecord]]:
    """List encrypted vault document metadata records for citizen."""
    enforce_owner_or_demo(user_id, request)

    stmt = select(DocumentVaultRecord).where(DocumentVaultRecord.user_id == user_id)
    result = await db.execute(stmt)
    records = result.scalars().all()
    return ApiResponse.ok([_to_doc_schema(r) for r in records])


@router.get("/vault/documents/{documentId}", response_model=ApiResponse[DocumentRecord])
async def get_document(
    documentId: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[DocumentRecord]:
    """Retrieve single document record and extracted attribute status."""
    record = await db.get(DocumentVaultRecord, documentId)
    if not record:
        raise NotFoundException(
            code="DOCUMENT_NOT_FOUND",
            message=f"Document with ID '{documentId}' not found in Vault.",
        )

    enforce_owner_or_demo(record.user_id, request)
    return ApiResponse.ok(_to_doc_schema(record))


@router.post("/vault/documents/metadata", response_model=ApiResponse[DocumentRecord])
async def upload_document_metadata(
    metadata: DocumentMetadataUpload,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[DocumentRecord]:
    """Upload document metadata to initialize OCR / verification pipeline."""
    caller_id = get_authenticated_user_id(request)
    target_user_id = metadata.userId or caller_id or "user-synth-001"
    enforce_owner_or_demo(target_user_id, request)

    doc_id = f"doc-{uuid.uuid4().hex[:10]}"
    now = datetime.now(UTC)

    record = DocumentVaultRecord(
        id=doc_id,
        user_id=target_user_id,
        file_name=metadata.fileName,
        file_size_bytes=metadata.fileSizeBytes,
        mime_type=metadata.mimeType,
        category=metadata.category,
        custom_label=metadata.customLabel,
        upload_state="uploaded",
        extraction_state="processing",
        user_confirmation_state="unconfirmed",
        verification_state="unverified",
        extracted_fields=[],
        created_at=now,
        updated_at=now,
        is_synthetic_document=True,
    )
    db.add(record)
    await db.flush()

    return ApiResponse.ok(_to_doc_schema(record))


@router.post("/vault/documents/{documentId}/confirm", response_model=ApiResponse[DocumentRecord])
async def confirm_extracted_fields(
    documentId: str,
    body: ConfirmFieldsRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[DocumentRecord]:
    """Citizen confirms or corrects OCR-extracted attributes."""
    record = await db.get(DocumentVaultRecord, documentId)
    if not record:
        raise NotFoundException(
            code="DOCUMENT_NOT_FOUND",
            message=f"Cannot confirm non-existent document '{documentId}'.",
        )

    enforce_owner_or_demo(record.user_id, request)

    current_fields = record.extracted_fields or []
    updated_fields: list[dict] = []

    for f in current_fields:
        f_dict = dict(f)
        k = f_dict.get("key")
        if k in body.fields:
            val = body.fields[k]
            f_dict["confirmedValue"] = val
            f_dict["isUserEdited"] = val != f_dict.get("extractedValue")
        updated_fields.append(f_dict)

    record.extracted_fields = updated_fields
    record.user_confirmation_state = "confirmed"
    record.updated_at = datetime.now(UTC)
    await db.flush()

    return ApiResponse.ok(_to_doc_schema(record))


@router.delete("/vault/documents/{documentId}", response_model=ApiResponse[bool])
async def delete_document(
    documentId: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[bool]:
    """Permanently delete document record and associated vault storage."""
    record = await db.get(DocumentVaultRecord, documentId)
    if not record:
        raise NotFoundException(
            code="DOCUMENT_NOT_FOUND",
            message=f"Cannot delete non-existent document '{documentId}'.",
        )

    enforce_owner_or_demo(record.user_id, request)

    await db.delete(record)
    await db.flush()
    return ApiResponse.ok(True)
