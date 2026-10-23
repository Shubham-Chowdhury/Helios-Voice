"""Automation Pipeline Report and Audit Persistence Models."""

from typing import Any

from sqlalchemy import Boolean, Float, Index, String, Text
from sqlalchemy.dialects.sqlite import JSON
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class AutomationReportRecord(Base, TimestampMixin):
    """Persisted record of an incoming text report or voice note and its full downstream automation."""

    __tablename__ = "automation_reports"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    correlation_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    channel: Mapped[str] = mapped_column(String(32), index=True, nullable=False)  # 'text_report' | 'voice_note'
    user_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    language: Mapped[str] = mapped_column(String(16), default="hi", nullable=False)

    # Input details
    raw_input_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    audio_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    audio_format: Mapped[str | None] = mapped_column(String(32), nullable=True)

    # Transcription details
    transcription: Mapped[str | None] = mapped_column(Text, nullable=True)
    transcription_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Extraction
    extracted_demographics: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    inquiry_type: Mapped[str] = mapped_column(String(64), default="general", nullable=False)  # 'scheme_inquiry', 'profile_report', 'hybrid'
    extracted_keywords: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)

    # Knowledge Retrieval (RAG)
    rag_retrieval_performed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    rag_skip_reason: Mapped[str | None] = mapped_column(String(128), nullable=True)
    retrieved_document_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    retrieved_versions: Mapped[list[int]] = mapped_column(JSON, default=list, nullable=False)

    # Matching & Deterministic Rules
    matched_scheme_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    top_scheme_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    eligibility_decision: Mapped[str] = mapped_column(String(32), default="inconclusive", nullable=False)  # 'accepted', 'needs_review', 'inconclusive'

    # Downstream Outcome & Response
    decision: Mapped[str] = mapped_column(String(32), nullable=False)  # 'accepted', 'needs_review', 'clarification_needed', 'inconclusive'
    spoken_response: Mapped[str] = mapped_column(Text, nullable=False)
    grounded_answer: Mapped[str | None] = mapped_column(Text, nullable=True)
    citations: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)

    # Notification & Idempotency
    notification_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    notification_status: Mapped[str | None] = mapped_column(String(32), nullable=True)  # 'created', 'skipped_no_consent', 'skipped_duplicate'
    idempotency_hash: Mapped[str] = mapped_column(String(64), index=True, nullable=False)

    # Audit & Tracing
    trace_stages: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    processing_duration_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    __table_args__ = (
        Index("idx_auto_reports_corr_id", "correlation_id"),
        Index("idx_auto_reports_hash", "idempotency_hash"),
        Index("idx_auto_reports_user", "user_id"),
    )
