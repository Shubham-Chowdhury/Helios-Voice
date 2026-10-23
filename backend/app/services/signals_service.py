"""Signals Notification Service."""

import uuid
from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.signals import SignalNotificationRecord


async def create_signal_notification(
    session: AsyncSession,
    user_id: str,
    category: str,
    title: str,
    message: str,
    priority: str = "medium",
    related_scheme_id: str | None = None,
    related_application_id: str | None = None,
    action_target_uri: str | None = None,
    action_label: str | None = None,
    delivery_status: str = "in_app_only",
    expires_at: datetime | None = None,
    is_synthetic: bool = False,
) -> SignalNotificationRecord:
    """Create a persistent signal notification record for a citizen."""
    notification_id = f"sig-{uuid.uuid4().hex[:8]}"
    now = datetime.now(UTC)

    record = SignalNotificationRecord(
        id=notification_id,
        user_id=user_id,
        category=category,
        priority=priority,
        title=title,
        message=message,
        related_scheme_id=related_scheme_id,
        related_application_id=related_application_id,
        action_target_uri=action_target_uri,
        action_label=action_label,
        is_read=False,
        read_at=None,
        delivery_status=delivery_status,
        delivered_at=None,
        expires_at=expires_at,
        is_synthetic_notification=is_synthetic,
    )
    session.add(record)
    await session.flush()
    return record
