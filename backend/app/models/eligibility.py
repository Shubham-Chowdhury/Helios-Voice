"""Eligibility Matching Persistence Models."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class EligibilityEvaluationRecord(Base, TimestampMixin):
    __tablename__ = "eligibility_evaluations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    scheme_id: Mapped[str] = mapped_column(
        String(128), ForeignKey("schemes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    user_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True
    )
    scheme_title: Mapped[str] = mapped_column(String(500), nullable=False)
    state: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, nullable=False)
    summary_reasons: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    evaluated_criteria: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    missing_information: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    estimated_benefit_summary: Mapped[str | None] = mapped_column(String(500), nullable=True)
    official_rule_reference: Mapped[str | None] = mapped_column(String(500), nullable=True)
    recommended_action: Mapped[str] = mapped_column(String(500), nullable=False)
    evaluated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
    engine_version: Mapped[str] = mapped_column(String(64), nullable=False)
    is_synthetic_evaluation: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    __table_args__ = (Index("idx_eval_scheme_user", "scheme_id", "user_id"),)
