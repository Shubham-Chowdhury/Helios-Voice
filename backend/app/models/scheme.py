"""Government Scheme Database Models."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, Float, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class SchemeRecord(Base, TimestampMixin):
    __tablename__ = "schemes"

    id: Mapped[str] = mapped_column(String(128), primary_key=True)
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    short_code: Mapped[str | None] = mapped_column(String(64), nullable=True)
    tagline: Mapped[str] = mapped_column(String(500), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    detailed_description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    jurisdiction: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    state: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    target_audience: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    benefits: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    eligibility_rules: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    required_documents: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    deadline_info: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    official_source: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    tags: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)

    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    popularity_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    publication_status: Mapped[str] = mapped_column(
        String(32), default="published", index=True, nullable=False
    )
    published_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
    is_synthetic_record: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    __table_args__ = (
        Index("idx_schemes_category_state", "category", "state"),
        Index("idx_schemes_jurisdiction", "jurisdiction"),
    )
