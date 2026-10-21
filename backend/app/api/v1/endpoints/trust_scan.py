"""TrustScan Verification API Endpoints."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundException, ValidationException
from app.core.response import ApiResponse
from app.db.session import get_db
from app.models.trust_scan import TrustScanReportRecord
from app.schemas.trust_scan import (
    SchemeVerificationReport,
    VerifyTargetRequest,
)
from app.services.trust_scan_analyzer import analyze_target

router = APIRouter()


def _to_report_schema(record: TrustScanReportRecord) -> SchemeVerificationReport:
    return SchemeVerificationReport(
        id=record.id,
        targetQueryOrUrl=record.target_query_or_url,
        associatedSchemeId=record.associated_scheme_id,
        overallState=record.overall_state,
        safetyScore=record.safety_score,
        executiveSummary=record.executive_summary,
        evidence=record.evidence or [],
        confirmedClaims=record.confirmed_claims or [],
        conflicts=record.conflicts or [],
        unknowns=record.unknowns or [],
        officialSources=record.official_sources or [],
        safeNextSteps=record.safe_next_steps or [],
        verifiedAt=record.verified_at.isoformat(),
        analyzerVersion=record.analyzer_version,
        isSyntheticReport=record.is_synthetic_report,
    )


@router.post("/trust-scan/verify", response_model=ApiResponse[SchemeVerificationReport])
async def verify_target(
    body: VerifyTargetRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[SchemeVerificationReport]:
    """Verify URL, WhatsApp message, or scheme claim against official government records."""
    query = body.get_query()
    if not query:
        raise ValidationException("Verification target cannot be empty. Please provide a URL or claim text.")

    # Execute forensic analysis (with strict SSRF defense)
    report = analyze_target(query)

    # Persist report record
    record = TrustScanReportRecord(
        id=report.id,
        target_query_or_url=report.targetQueryOrUrl,
        associated_scheme_id=report.associatedSchemeId,
        overall_state=report.overallState,
        safety_score=report.safetyScore,
        executive_summary=report.executiveSummary,
        evidence=[e.model_dump() for e in report.evidence],
        confirmed_claims=[c.model_dump() for c in report.confirmedClaims],
        conflicts=[c.model_dump() for c in report.conflicts],
        unknowns=report.unknowns,
        official_sources=report.officialSources,
        safe_next_steps=[s.model_dump() for s in report.safeNextSteps],
        analyzer_version=report.analyzerVersion,
        verified_at=datetime.now(UTC),
        is_synthetic_report=report.isSyntheticReport,
    )
    db.add(record)
    await db.flush()

    return ApiResponse.ok(report)


@router.get("/trust-scan/reports/{reportId}", response_model=ApiResponse[SchemeVerificationReport])
async def get_report(
    reportId: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[SchemeVerificationReport]:
    """Retrieve an existing forensic verification report by ID."""
    record = await db.get(TrustScanReportRecord, reportId)
    if not record:
        raise NotFoundException(
            code="REPORT_NOT_FOUND",
            message=f"Verification report with ID '{reportId}' not found.",
        )

    return ApiResponse.ok(_to_report_schema(record))


@router.get("/trust-scan/recent", response_model=ApiResponse[list[SchemeVerificationReport]])
async def list_recent_reports(
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[list[SchemeVerificationReport]]:
    """List recent verification reports for community awareness."""
    stmt = select(TrustScanReportRecord).order_by(TrustScanReportRecord.verified_at.desc()).limit(20)
    result = await db.execute(stmt)
    records = result.scalars().all()
    return ApiResponse.ok([_to_report_schema(r) for r in records])
