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
    consent_dict = dict(record.consent or {})
    if "consentTimestamp" not in consent_dict:
        consent_dict["consentTimestamp"] = record.updated_at.isoformat() if record.updated_at else datetime.now(UTC).isoformat()
    if "consentVersion" not in consent_dict:
        consent_dict["consentVersion"] = "1.2.0"
    if "hasConsentedToEligibilityMatching" not in consent_dict:
        consent_dict["hasConsentedToEligibilityMatching"] = True
    if "hasConsentedToDocumentAnalysis" not in consent_dict:
        consent_dict["hasConsentedToDocumentAnalysis"] = True
    if "hasConsentedToAnonymousAnalytics" not in consent_dict:
        consent_dict["hasConsentedToAnonymousAnalytics"] = False
    if "allowDataRetentionForContinuousMatching" not in consent_dict:
        consent_dict["allowDataRetentionForContinuousMatching"] = True

    return UserProfile(
        id=record.user_id,
        displayName=record.display_name,
        email=record.email if hasattr(record, "email") else None,
        phoneNumberMasked=record.phone_masked,
        demographics=record.demographics or {},
        preferredLanguage=record.preferred_language or "en",
        notificationPreferences=record.notification_preferences or {},
        consent=consent_dict,
        createdAt=record.created_at.isoformat() if record.created_at else datetime.now(UTC).isoformat(),
        updatedAt=record.updated_at.isoformat() if record.updated_at else datetime.now(UTC).isoformat(),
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


@router.put("/profiles/{userId}", response_model=ApiResponse[UserProfile])
async def upsert_profile(
    userId: str,
    updates: ProfileUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[UserProfile]:
    """Create or update user profile with confirmed demographics and preferences."""
    enforce_owner_or_demo(userId, request)

    # 1. Ensure UserRecord exists
    from app.models.user import UserRecord
    user = await db.get(UserRecord, userId)
    if not user:
        user = UserRecord(id=userId, email=updates.email, is_active=True)
        db.add(user)
        await db.flush()

    # 2. Get or create UserProfileRecord
    profile = await db.get(UserProfileRecord, userId)
    now = datetime.now(UTC)

    # Collect demographics from updates.demographics and top-level fields
    demo_data = dict(updates.demographics or {})
    if updates.state is not None:
        demo_data["state"] = updates.state
    if updates.age is not None:
        demo_data["age"] = updates.age
    if updates.occupation is not None:
        demo_data["occupation"] = updates.occupation
    if updates.incomeBracket is not None:
        demo_data["annualIncomeBracket"] = updates.incomeBracket
        demo_data["incomeBracket"] = updates.incomeBracket
    if updates.casteCategory is not None:
        demo_data["socialCategory"] = updates.casteCategory
        demo_data["casteCategory"] = updates.casteCategory
    if updates.educationLevel is not None:
        demo_data["highestEducationLevel"] = updates.educationLevel
        demo_data["educationLevel"] = updates.educationLevel

    if not profile:
        profile = UserProfileRecord(
            user_id=userId,
            display_name=updates.displayName or f"Citizen-{userId[-6:]}",
            phone_masked=updates.phoneNumberMasked,
            preferred_language=updates.preferredLanguage or "en",
            demographics=demo_data,
            notification_preferences=updates.notificationPreferences or {
                "enableInApp": True,
                "enableEmail": False,
                "enableSms": True,
                "frequency": "immediate",
                "notifyOnDeadlineApproaching": True,
                "notifyOnSchemeUpdate": True,
                "notifyOnStatusChange": True,
                "notifyOnSecurityAlert": True,
            },
            consent={
                "hasConsentedToEligibilityMatching": True,
                "hasConsentedToDocumentAnalysis": True,
                "hasConsentedToAnonymousAnalytics": False,
                "allowDataRetentionForContinuousMatching": True,
                "consentTimestamp": now.isoformat(),
                "consentVersion": "1.2.0",
            },
            is_synthetic_demo_profile=False,
            created_at=now,
            updated_at=now,
        )
        db.add(profile)
    else:
        if updates.displayName is not None:
            profile.display_name = updates.displayName
        if updates.phoneNumberMasked is not None:
            profile.phone_masked = updates.phoneNumberMasked
        if updates.preferredLanguage is not None:
            profile.preferred_language = updates.preferredLanguage
        if demo_data:
            current_demographics = dict(profile.demographics or {})
            current_demographics.update(demo_data)
            profile.demographics = current_demographics
        if updates.notificationPreferences is not None:
            current_prefs = dict(profile.notification_preferences or {})
            current_prefs.update(updates.notificationPreferences)
            profile.notification_preferences = current_prefs
        profile.updated_at = now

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
        # Auto-create UserRecord and default profile if not yet created
        from app.models.user import UserRecord
        user = await db.get(UserRecord, userId)
        if not user:
            user = UserRecord(id=userId, email=None, is_active=True)
            db.add(user)
            await db.flush()
        now = datetime.now(UTC)
        profile = UserProfileRecord(
            user_id=userId,
            display_name=f"Citizen-{userId[-6:]}",
            preferred_language="en",
            demographics={},
            notification_preferences={"enableInApp": True, "notifyOnSchemeUpdate": True},
            consent=consent_data.model_dump(),
            is_synthetic_demo_profile=False,
            created_at=now,
            updated_at=now,
        )
        db.add(profile)
        await db.flush()
    else:
        consent_dict = consent_data.model_dump()
        if not consent_dict.get("consentTimestamp"):
            consent_dict["consentTimestamp"] = datetime.now(UTC).isoformat()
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
