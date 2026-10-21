"""User, Profile, and Consent Database Models."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin


class UserRecord(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    profile: Mapped["UserProfileRecord"] = relationship(
        "UserProfileRecord",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class UserProfileRecord(Base, TimestampMixin):
    __tablename__ = "user_profiles"

    user_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    display_name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone_masked: Mapped[str | None] = mapped_column(String(32), nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(16), default="en", nullable=False)
    demographics: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    notification_preferences: Mapped[dict[str, Any]] = mapped_column(
        JSON, default=dict, nullable=False
    )
    consent: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    is_synthetic_demo_profile: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    user: Mapped["UserRecord"] = relationship("UserRecord", back_populates="profile")


class ConsentAuditRecord(Base, TimestampMixin):
    __tablename__ = "consent_audit_records"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    has_consented_matching: Mapped[bool] = mapped_column(Boolean, nullable=False)
    has_consented_doc_analysis: Mapped[bool] = mapped_column(Boolean, nullable=False)
    has_consented_analytics: Mapped[bool] = mapped_column(Boolean, nullable=False)
    allow_data_retention: Mapped[bool] = mapped_column(Boolean, nullable=False)
    consent_version: Mapped[str] = mapped_column(String(32), nullable=False)
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
