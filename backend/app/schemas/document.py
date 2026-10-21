"""Pydantic schemas for Document Vault (Vault feature)."""

from pydantic import BaseModel, Field


class ExtractedFieldAttribute(BaseModel):
    key: str
    label: str
    extractedValue: str
    confirmedValue: str | None = None
    confidence: float = Field(ge=0.0, le=1.0, default=0.95)
    isUserEdited: bool = False


class DocumentRecord(BaseModel):
    id: str
    userId: str
    fileName: str
    fileSizeBytes: int
    mimeType: str
    category: str
    customLabel: str | None = None
    uploadState: str = "uploaded"
    extractionState: str = "unprocessed"
    userConfirmationState: str = "unconfirmed"
    verificationState: str = "unverified"
    extractedFields: list[ExtractedFieldAttribute] = Field(default_factory=list)
    issuingAuthority: str | None = None
    issuedDate: str | None = None
    expiryDate: str | None = None
    certificateIdentifierMasked: str | None = None
    createdAt: str
    updatedAt: str
    isSyntheticDocument: bool = False


class DocumentMetadataUpload(BaseModel):
    userId: str | None = None
    fileName: str = "document.pdf"
    fileSizeBytes: int = 102400
    mimeType: str = "application/pdf"
    category: str = "other"
    customLabel: str | None = None


class ConfirmFieldsRequest(BaseModel):
    fields: dict[str, str]
