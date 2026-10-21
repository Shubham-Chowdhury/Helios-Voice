"""TrustScan Verification Report Persistence Models."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, Float, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class TrustScanReportRecord(Base, TimestampMixin):
    __tablename__ = "trust_scan_reports"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    target_query_or_url: Mapped[str] = mapped_column(Text, index=True, nullable=False)
    associated_scheme_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    overall_state: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    safety_score: Mapped[float] = mapped_column(Float, nullable=False)
    executive_summary: Mapped[str] = mapped_column(Text, nullable=False)
    evidence: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    confirmed_claims: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    conflicts: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    unknowns: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    official_sources: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    safe_next_steps: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    analyzer_version: Mapped[str] = mapped_column(String(64), nullable=False)
    verified_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
    is_synthetic_report: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    __table_args__ = (Index("idx_trust_scan_state_score", "overall_state", "safety_score"),)
