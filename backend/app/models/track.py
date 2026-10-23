"""Application Tracking Persistence Models."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class ApplicationRecord(Base, TimestampMixin):
    __tablename__ = "applications"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    scheme_id: Mapped[str] = mapped_column(
        String(128), ForeignKey("schemes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    scheme_title: Mapped[str] = mapped_column(String(500), nullable=False)
    official_reference_number: Mapped[str | None] = mapped_column(String(128), nullable=True)

    current_status: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    status_label: Mapped[str] = mapped_column(String(128), nullable=False)
    status_description: Mapped[str] = mapped_column(Text, nullable=False)
    last_status_sync_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )

    timeline: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    missing_requirements: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    confirmation_checkpoints: Mapped[dict[str, Any]] = mapped_column(
        JSON, default=dict, nullable=False
    )

    official_tracking_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    nodal_office_address: Mapped[str | None] = mapped_column(Text, nullable=True)
    helpline_phone: Mapped[str | None] = mapped_column(String(64), nullable=True)

    applied_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_synthetic_application: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Scheme Registration & Change-Tracking Fields
    notification_consent: Mapped[bool] = mapped_column(Boolean, default=True, nullable=True)
    registration_confirmed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    eligibility_assessment: Mapped[dict[str, Any] | None] = mapped_column(
        JSON, default=dict, nullable=True
    )
    assessed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    preparation_status: Mapped[str | None] = mapped_column(
        String(64), default="ready_for_review", nullable=True
    )
    collected_data: Mapped[dict[str, Any] | None] = mapped_column(JSON, default=dict, nullable=True)
    scheme_version_checked: Mapped[int | None] = mapped_column(Integer, default=1, nullable=True)
    last_scheme_update_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    withdrawn_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cancellation_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    __table_args__ = (Index("idx_app_user_status", "user_id", "current_status"),)
