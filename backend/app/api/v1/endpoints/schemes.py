"""Government Scheme Catalog Endpoints (Discover feature)."""

import math

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundException
from app.core.response import ApiResponse, PaginatedResponse
from app.db.session import get_db
from app.models.scheme import SchemeRecord
from app.schemas.scheme import YojnaScheme

router = APIRouter()


def _to_scheme_schema(record: SchemeRecord) -> YojnaScheme:
    return YojnaScheme(
        id=record.id,
        slug=record.slug,
        title=record.title,
        shortCode=record.short_code,
        tagline=record.tagline,
        summary=record.summary,
        detailedDescription=record.detailed_description,
        category=record.category,
        jurisdiction=record.jurisdiction,
        state=record.state,
        targetAudience=record.target_audience or [],
        benefits=record.benefits or [],
        eligibilityRules=record.eligibility_rules or [],
        requiredDocuments=record.required_documents or [],
        deadlineInfo=record.deadline_info or {},
        officialSource=record.official_source or {},
        tags=record.tags or [],
        isFeatured=record.is_featured,
        popularityScore=record.popularity_score,
        publishedAt=record.published_at.isoformat(),
        updatedAt=record.updated_at.isoformat(),
        isSyntheticRecord=record.is_synthetic_record,
    )


@router.get("/schemes", response_model=ApiResponse[PaginatedResponse[YojnaScheme]])
async def list_schemes(
    category: str | None = Query(None, description="Filter by scheme category"),
    state: str | None = Query(None, description="Filter by Indian State/UT"),
    jurisdiction: str | None = Query(None, description="Filter by central, state, or joint"),
    q: str | None = Query(None, description="Free text search query"),
    include_synthetic: bool = Query(False, description="Include synthetic test schemes (Demo Mode only)"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Page size"),
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[PaginatedResponse[YojnaScheme]]:
    """List schemes with category, state, jurisdiction, and keyword filtering."""
    stmt = select(SchemeRecord).where(SchemeRecord.publication_status == "published")
    if not include_synthetic:
        stmt = stmt.where(SchemeRecord.is_synthetic_record.is_(False))

    if category:
        stmt = stmt.where(SchemeRecord.category == category)

    if jurisdiction:
        stmt = stmt.where(SchemeRecord.jurisdiction == jurisdiction)

    if state and state != "All India":
        stmt = stmt.where(
            or_(
                SchemeRecord.state == state,
                SchemeRecord.state == "All India",
                SchemeRecord.state.is_(None),
            )
        )

    if q:
        query_pattern = f"%{q.strip().lower()}%"
        stmt = stmt.where(
            or_(
                SchemeRecord.title.ilike(query_pattern),
                SchemeRecord.summary.ilike(query_pattern),
                SchemeRecord.tagline.ilike(query_pattern),
            )
        )

    # Fetch all matching to accurately count and paginate
    result = await db.execute(stmt)
    records = result.scalars().all()

    total = len(records)
    total_pages = max(1, math.ceil(total / page_size))
    start = (page - 1) * page_size
    page_items = records[start : start + page_size]

    items = [_to_scheme_schema(r) for r in page_items]

    paginated = PaginatedResponse(
        items=items,
        total=total,
        page=page,
        pageSize=page_size,
        totalPages=total_pages,
        hasNext=page < total_pages,
        hasPrev=page > 1,
    )

    return ApiResponse.ok(paginated)


@router.get("/schemes/search", response_model=ApiResponse[list[YojnaScheme]])
async def search_schemes(
    q: str = Query(..., min_length=1, description="Search term query"),
    include_synthetic: bool = Query(False, description="Include synthetic test schemes (Demo Mode only)"),
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[list[YojnaScheme]]:
    """Full-text keyword search across scheme titles, summaries, and tags."""
    query_pattern = f"%{q.strip().lower()}%"
    stmt = (
        select(SchemeRecord)
        .where(
            SchemeRecord.publication_status == "published",
            or_(
                SchemeRecord.title.ilike(query_pattern),
                SchemeRecord.summary.ilike(query_pattern),
                SchemeRecord.tagline.ilike(query_pattern),
            ),
        )
    )
    if not include_synthetic:
        stmt = stmt.where(SchemeRecord.is_synthetic_record.is_(False))
    result = await db.execute(stmt)
    records = result.scalars().all()
    return ApiResponse.ok([_to_scheme_schema(r) for r in records])


@router.get("/schemes/slug/{slug}", response_model=ApiResponse[YojnaScheme])
async def get_scheme_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[YojnaScheme]:
    """Retrieve full scheme details by SEO slug."""
    stmt = select(SchemeRecord).where(
        SchemeRecord.slug == slug,
        SchemeRecord.publication_status == "published",
        SchemeRecord.is_synthetic_record.is_(False),
    )
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="SCHEME_NOT_FOUND",
            message=f"Scheme with slug '{slug}' was not found.",
        )

    return ApiResponse.ok(_to_scheme_schema(record))


@router.get("/schemes/{id}", response_model=ApiResponse[YojnaScheme])
async def get_scheme_by_id(
    id: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[YojnaScheme]:
    """Retrieve full scheme details by ID."""
    record = await db.get(SchemeRecord, id)

    if not record or record.publication_status != "published" or record.is_synthetic_record:
        raise NotFoundException(
            code="SCHEME_NOT_FOUND",
            message=f"Scheme with ID '{id}' was not found.",
        )

    return ApiResponse.ok(_to_scheme_schema(record))
