"""Pulse Monitoring API Endpoints (Pulse feature)."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundException
from app.core.response import ApiResponse
from app.db.session import get_db
from app.models.pulse import PulseUpdateRecord
from app.schemas.pulse import PulseSchemeUpdate

router = APIRouter()


def _to_pulse_schema(record: PulseUpdateRecord) -> PulseSchemeUpdate:
    return PulseSchemeUpdate(
        id=record.id,
        schemeId=record.scheme_id,
        schemeTitle=record.scheme_title,
        changeType=record.change_type,
        headline=record.headline,
        changeSummary=record.change_summary,
        detailedDiff=record.detailed_diff or [],
        impactLevel=record.impact_level,
        sourceTimestamp=record.source_timestamp.isoformat(),
        officialGazetteRef=record.official_gazette_ref,
        officialSourceUrl=record.official_source_url,
        effectiveDate=record.effective_date.isoformat(),
        isSyntheticUpdate=record.is_synthetic_update,
    )


@router.get("/pulse/updates", response_model=ApiResponse[list[PulseSchemeUpdate]])
async def list_updates(
    scheme_id: str | None = Query(None, description="Optional scheme ID filter"),
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[list[PulseSchemeUpdate]]:
    """List scheme policy amendments, guideline updates, and deadline changes."""
    stmt = select(PulseUpdateRecord).order_by(PulseUpdateRecord.effective_date.desc())
    if scheme_id:
        stmt = stmt.where(PulseUpdateRecord.scheme_id == scheme_id)

    result = await db.execute(stmt)
    records = result.scalars().all()
    return ApiResponse.ok([_to_pulse_schema(r) for r in records])


@router.get("/pulse/updates/{updateId}", response_model=ApiResponse[PulseSchemeUpdate])
async def get_update(
    updateId: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[PulseSchemeUpdate]:
    """Retrieve full details and diff of a specific policy update."""
    record = await db.get(PulseUpdateRecord, updateId)
    if not record:
        raise NotFoundException(
            code="PULSE_UPDATE_NOT_FOUND",
            message=f"Pulse update with ID '{updateId}' not found.",
        )

    return ApiResponse.ok(_to_pulse_schema(record))
