"""Pulse Scheme Updates Persistence Models."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class PulseUpdateRecord(Base, TimestampMixin):
    __tablename__ = "pulse_updates"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    scheme_id: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    scheme_title: Mapped[str] = mapped_column(String(500), nullable=False)
    change_type: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    headline: Mapped[str] = mapped_column(String(500), nullable=False)
    change_summary: Mapped[str] = mapped_column(Text, nullable=False)
    detailed_diff: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    impact_level: Mapped[str] = mapped_column(String(32), default="medium", nullable=False)
    source_timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    official_gazette_ref: Mapped[str | None] = mapped_column(String(255), nullable=True)
    official_source_url: Mapped[str] = mapped_column(String(1000), nullable=False)
    effective_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
    is_synthetic_update: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    __table_args__ = (Index("idx_pulse_scheme_effective", "scheme_id", "effective_date"),)
