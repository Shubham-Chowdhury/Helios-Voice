"""Signals Notification Endpoints."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundException
from app.core.response import ApiResponse
from app.core.security import enforce_owner_or_demo
from app.db.session import get_db
from app.models.signals import SignalNotificationRecord
from app.schemas.signals import MarkAllAsReadRequest, SignalNotificationResponse

router = APIRouter()


@router.get("", response_model=ApiResponse[list[SignalNotificationResponse]], summary="List Citizen Signal Notifications")
async def list_notifications(
    request: Request,
    user_id: str = Query(..., description="Target citizen user ID"),
    unread_only: bool = Query(False, description="Filter for unacknowledged notifications only"),
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[list[SignalNotificationResponse]]:
    """Retrieve signals/notifications for the authenticated citizen with optional unread filter."""
    enforce_owner_or_demo(user_id, request)

    stmt = select(SignalNotificationRecord).where(SignalNotificationRecord.user_id == user_id)
    if unread_only:
        stmt = stmt.where(SignalNotificationRecord.is_read.is_(False))

    stmt = stmt.order_by(SignalNotificationRecord.created_at.desc())
    result = await db.execute(stmt)
    records = result.scalars().all()

    data = [
        SignalNotificationResponse.model_validate(r)
        for r in records
    ]
    return ApiResponse.ok(data)


@router.patch("/{notification_id}/read", response_model=ApiResponse[SignalNotificationResponse], summary="Mark Notification as Read")
async def mark_as_read(
    request: Request,
    notification_id: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[SignalNotificationResponse]:
    """Acknowledge and mark a single notification as read."""
    stmt = select(SignalNotificationRecord).where(SignalNotificationRecord.id == notification_id)
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="NOTIFICATION_NOT_FOUND",
            message=f"Notification with ID '{notification_id}' not found.",
        )

    enforce_owner_or_demo(record.user_id, request)

    record.is_read = True
    record.read_at = datetime.now(UTC)
    if record.delivery_status != "in_app_only":
        record.delivery_status = "read"
    await db.commit()
    await db.refresh(record)

    data = SignalNotificationResponse.model_validate(record)
    return ApiResponse.ok(data)


@router.post("/read-all", response_model=ApiResponse[bool], summary="Mark All Notifications as Read")
async def mark_all_as_read(
    request: Request,
    payload: MarkAllAsReadRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[bool]:
    """Mark all unread notifications for a citizen as read in a single atomic transaction."""
    from sqlalchemy import case

    enforce_owner_or_demo(payload.user_id, request)

    now = datetime.now(UTC)
    stmt = (
        update(SignalNotificationRecord)
        .where(
            SignalNotificationRecord.user_id == payload.user_id,
            SignalNotificationRecord.is_read.is_(False),
        )
        .values(
            is_read=True,
            read_at=now,
            delivery_status=case(
                (SignalNotificationRecord.delivery_status == "in_app_only", "in_app_only"),
                else_="read",
            ),
        )
    )
    await db.execute(stmt)
    await db.commit()

    return ApiResponse.ok(True)
