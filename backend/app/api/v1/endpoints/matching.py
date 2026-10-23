"""Eligibility Evaluation API Endpoints (Match feature)."""

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundException
from app.core.response import ApiResponse
from app.core.security import get_authenticated_user_id
from app.db.session import get_db
from app.models.scheme import SchemeRecord
from app.schemas.eligibility import (
    EvaluateBatchRequest,
    EvaluateSingleRequest,
    SchemeEligibilityMatch,
)
from app.services.eligibility_engine import evaluate_scheme

router = APIRouter()


@router.post("/matching/evaluate/{schemeId}", response_model=ApiResponse[SchemeEligibilityMatch])
async def evaluate_single_scheme(
    schemeId: str,
    body: EvaluateSingleRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[SchemeEligibilityMatch]:
    """Evaluate citizen profile demographics against a specific scheme's rules."""
    scheme = await db.get(SchemeRecord, schemeId)
    if not scheme or scheme.publication_status != "published" or scheme.is_synthetic_record:
        raise NotFoundException(
            code="SCHEME_NOT_FOUND",
            message=f"Scheme with ID '{schemeId}' was not found or is not published.",
        )

    user_id = get_authenticated_user_id(request)
    match_result = evaluate_scheme(scheme, body.demographics, user_id=user_id)
    return ApiResponse.ok(match_result)


@router.post("/matching/batch-evaluate", response_model=ApiResponse[list[SchemeEligibilityMatch]])
async def batch_evaluate_schemes(
    body: EvaluateBatchRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[list[SchemeEligibilityMatch]]:
    """Batch evaluate citizen demographics across multiple schemes."""
    if not body.scheme_ids:
        return ApiResponse.ok([])

    # Cap batch evaluation limit to prevent unbounded processing
    capped_ids = body.scheme_ids[:50]
    stmt = select(SchemeRecord).where(
        SchemeRecord.id.in_(capped_ids),
        SchemeRecord.publication_status == "published",
        SchemeRecord.is_synthetic_record.is_(False),
    )
    result = await db.execute(stmt)
    schemes = {s.id: s for s in result.scalars().all()}

    user_id = get_authenticated_user_id(request)
    evaluations: list[SchemeEligibilityMatch] = []

    for sid in capped_ids:
        scheme = schemes.get(sid)
        if scheme:
            match_res = evaluate_scheme(scheme, body.demographics, user_id=user_id)
            evaluations.append(match_res)

    return ApiResponse.ok(evaluations)
