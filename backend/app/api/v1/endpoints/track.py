"""Track Application Guidance Endpoints."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from app.core.errors import NotFoundException
from app.core.response import ApiResponse
from app.core.security import enforce_owner_or_demo
from app.db.session import get_db
from app.models.track import ApplicationRecord
from app.schemas.track import ApplicationRecordResponse, ConfirmCheckpointRequest

router = APIRouter()


@router.get(
    "/applications",
    response_model=ApiResponse[list[ApplicationRecordResponse]],
    summary="List Citizen Applications",
)
async def list_applications(
    request: Request,
    user_id: str = Query(..., description="Target citizen user ID"),
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[list[ApplicationRecordResponse]]:
    """Retrieve all tracked benefit applications for the authenticated citizen."""
    enforce_owner_or_demo(user_id, request)

    stmt = (
        select(ApplicationRecord)
        .where(ApplicationRecord.user_id == user_id)
        .order_by(ApplicationRecord.created_at.desc())
    )
    result = await db.execute(stmt)
    records = result.scalars().all()

    data = [ApplicationRecordResponse.model_validate(r) for r in records]
    return ApiResponse.ok(data)


@router.get(
    "/applications/{application_id}",
    response_model=ApiResponse[ApplicationRecordResponse],
    summary="Get Application Details",
)
async def get_application(
    request: Request,
    application_id: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[ApplicationRecordResponse]:
    """Retrieve detailed application timeline, missing requirements, and status checkpoints."""
    stmt = select(ApplicationRecord).where(ApplicationRecord.id == application_id)
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="APPLICATION_NOT_FOUND",
            message=f"Application with ID '{application_id}' not found.",
        )

    enforce_owner_or_demo(record.user_id, request)
    return ApiResponse.ok(ApplicationRecordResponse.model_validate(record))


@router.post(
    "/applications/{application_id}/checkpoints",
    response_model=ApiResponse[ApplicationRecordResponse],
    summary="Confirm Tracking Checkpoint",
)
async def confirm_checkpoint(
    request: Request,
    application_id: str,
    payload: ConfirmCheckpointRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[ApplicationRecordResponse]:
    """Record citizen explicit confirmation of an application stage."""
    stmt = select(ApplicationRecord).where(ApplicationRecord.id == application_id)
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="APPLICATION_NOT_FOUND",
            message=f"Cannot confirm checkpoint on missing application '{application_id}'.",
        )

    enforce_owner_or_demo(record.user_id, request)

    now = datetime.now(UTC).isoformat()
    checkpoints = dict(record.confirmation_checkpoints or {})
    checkpoints[payload.checkpoint] = True

    if payload.checkpoint == "hasUserConfirmedSubmission":
        checkpoints["submissionConfirmedAt"] = now
    elif payload.checkpoint == "hasUserConfirmedApproval":
        checkpoints["approvalConfirmedAt"] = now
    elif payload.checkpoint == "hasUserConfirmedDisbursement":
        checkpoints["disbursementConfirmedAt"] = now

    record.confirmation_checkpoints = checkpoints
    record.updated_at = datetime.now(UTC)
    flag_modified(record, "confirmation_checkpoints")

    await db.commit()
    await db.refresh(record)

    return ApiResponse.ok(ApplicationRecordResponse.model_validate(record))
