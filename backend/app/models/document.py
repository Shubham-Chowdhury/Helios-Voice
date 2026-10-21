"""Document Vault Persistence Models."""

from datetime import datetime
from typing import Any

from sqlalchemy import JSON, BigInteger, Boolean, DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class DocumentVaultRecord(Base, TimestampMixin):
    __tablename__ = "vault_documents"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    mime_type: Mapped[str] = mapped_column(String(128), nullable=False)
    category: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    custom_label: Mapped[str | None] = mapped_column(String(255), nullable=True)

    upload_state: Mapped[str] = mapped_column(String(32), default="uploaded", nullable=False)
    extraction_state: Mapped[str] = mapped_column(String(32), default="unprocessed", nullable=False)
    user_confirmation_state: Mapped[str] = mapped_column(
        String(32), default="unconfirmed", nullable=False
    )
    verification_state: Mapped[str] = mapped_column(
        String(32), default="unverified", nullable=False
    )

    extracted_fields: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )

    issuing_authority: Mapped[str | None] = mapped_column(String(255), nullable=True)
    issued_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    expiry_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    certificate_identifier_masked: Mapped[str | None] = mapped_column(String(128), nullable=True)

    storage_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    checksum_sha256: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_synthetic_document: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    __table_args__ = (Index("idx_vault_user_category", "user_id", "category"),)
