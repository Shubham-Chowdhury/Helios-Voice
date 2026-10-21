"""User Profile and Consent API Endpoints."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundException
from app.core.response import ApiResponse
from app.core.security import enforce_owner_or_demo
from app.db.session import get_db
from app.models.user import ConsentAuditRecord, UserProfileRecord
from app.schemas.profile import ConsentRecord, ProfileUpdate, UserProfile

router = APIRouter()


def _to_profile_schema(record: UserProfileRecord) -> UserProfile:
    return UserProfile(
        id=record.user_id,
        displayName=record.display_name,
        email=record.email if hasattr(record, "email") else None,
        phoneNumberMasked=record.phone_masked,
        demographics=record.demographics,
        preferredLanguage=record.preferred_language,
        notificationPreferences=record.notification_preferences,
        consent=record.consent,
        createdAt=record.created_at.isoformat(),
        updatedAt=record.updated_at.isoformat(),
        isSyntheticDemoProfile=record.is_synthetic_demo_profile,
    )


@router.get("/profiles/{userId}", response_model=ApiResponse[UserProfile])
async def get_profile(
    userId: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[UserProfile]:
    """Retrieve user profile by citizen ID."""
    enforce_owner_or_demo(userId, request)

    profile = await db.get(UserProfileRecord, userId)
    if not profile:
        raise NotFoundException(
            code="PROFILE_NOT_FOUND",
            message=f"User profile '{userId}' was not found.",
        )

    return ApiResponse.ok(_to_profile_schema(profile))


@router.patch("/profiles/{userId}", response_model=ApiResponse[UserProfile])
async def update_profile(
    userId: str,
    updates: ProfileUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[UserProfile]:
    """Partially update user demographics, language, or notification preferences."""
    enforce_owner_or_demo(userId, request)

    profile = await db.get(UserProfileRecord, userId)
    if not profile:
        raise NotFoundException(
            code="PROFILE_NOT_FOUND",
            message=f"Cannot update non-existent profile '{userId}'.",
        )

    if updates.displayName is not None:
        profile.display_name = updates.displayName
    if updates.phoneNumberMasked is not None:
        profile.phone_masked = updates.phoneNumberMasked
    if updates.preferredLanguage is not None:
        profile.preferred_language = updates.preferredLanguage
    if updates.demographics is not None:
        current_demographics = dict(profile.demographics or {})
        current_demographics.update(updates.demographics)
        profile.demographics = current_demographics
    if updates.notificationPreferences is not None:
        current_prefs = dict(profile.notification_preferences or {})
        current_prefs.update(updates.notificationPreferences)
        profile.notification_preferences = current_prefs

    profile.updated_at = datetime.now(UTC)
    await db.flush()

    return ApiResponse.ok(_to_profile_schema(profile))


@router.post("/profiles/{userId}/consent", response_model=ApiResponse[bool])
async def record_consent(
    userId: str,
    consent_data: ConsentRecord,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[bool]:
    """Record auditable consent update for a citizen."""
    enforce_owner_or_demo(userId, request)

    profile = await db.get(UserProfileRecord, userId)
    if not profile:
        raise NotFoundException(
            code="PROFILE_NOT_FOUND",
            message=f"Cannot record consent for non-existent profile '{userId}'.",
        )

    consent_dict = consent_data.model_dump()
    profile.consent = consent_dict
    profile.updated_at = datetime.now(UTC)

    # Persist immutable audit log entry
    audit_record = ConsentAuditRecord(
        id=f"consent-{userId}-{int(datetime.now(UTC).timestamp())}",
        user_id=userId,
        has_consented_matching=consent_data.hasConsentedToEligibilityMatching,
        has_consented_doc_analysis=consent_data.hasConsentedToDocumentAnalysis,
        has_consented_analytics=consent_data.hasConsentedToAnonymousAnalytics,
        allow_data_retention=consent_data.allowDataRetentionForContinuousMatching,
        consent_version=consent_data.consentVersion,
        recorded_at=datetime.now(UTC),
    )
    db.add(audit_record)
    await db.flush()

    return ApiResponse.ok(True)
