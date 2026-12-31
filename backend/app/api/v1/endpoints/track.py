"""Track Application Guidance Endpoints."""

import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from app.core.errors import NotFoundException, ValidationException
from app.core.response import ApiResponse
from app.core.security import enforce_owner_or_demo
from app.db.session import get_db
from app.models.scheme import SchemeRecord
from app.models.track import ApplicationRecord
from app.models.user import UserProfileRecord, UserRecord
from app.schemas.profile import UserDemographics
from app.schemas.track import (
    ApplicationRecordResponse,
    AssessmentResponse,
    ConfirmCheckpointRequest,
    ConfirmRegistrationRequest,
    InitiateRegistrationRequest,
    InitiateRegistrationResponse,
    RegistrationQuestionItem,
    TrackSchemeRequest,
    UntrackResponse,
    UpdatePreparationRequest,
    WithdrawRegistrationRequest,
)
from app.services.eligibility_engine import evaluate_scheme

router = APIRouter()


def _generate_scheme_questions(
    scheme: SchemeRecord,
    profile: UserProfileRecord | None,
) -> list[RegistrationQuestionItem]:
    """Generate scheme-specific preparation questions based on Knowledge Store rules."""
    questions: list[RegistrationQuestionItem] = []
    user_demo = (profile.demographics if profile else {}) or {}

    # 1. Check scheme-specific document and eligibility requirements
    category = (scheme.category or "").lower()
    scheme_id = scheme.id.lower()

    if "kisan" in scheme_id or "pm-kisan" in scheme_id or "agriculture" in category:
        questions.append(
            RegistrationQuestionItem(
                id="q-landholding",
                fieldName="landHolding",
                questionEn="Do you or your family own cultivable agricultural land registered in your name?",
                questionHi="क्या आपके या आपके परिवार के नाम पर खेती योग्य कृषि भूमि दर्ज है?",
                rationaleEn="PM-KISAN income support is statutory for small/marginal landholding farmer families.",
                rationaleHi="पीएम-किसान सहायता केवल उन किसान परिवारों के लिए है जिनके नाम पर कृषि भूमि दर्ज है।",
                inputType="select",
                options=[
                    {"label": "Yes, under 2 hectares", "labelHi": "हाँ, 2 हेक्टेयर से कम", "value": "under_2_hectares"},
                    {"label": "Yes, 2 to 5 hectares", "labelHi": "हाँ, 2 से 5 हेक्टेयर", "value": "2_to_5_hectares"},
                    {"label": "No land ownership", "labelHi": "कोई भूमि नहीं", "value": "none"},
                ],
            )
        )
        questions.append(
            RegistrationQuestionItem(
                id="q-ekyc",
                fieldName="aadhaarEkycStatus",
                questionEn="Is your Aadhaar number linked and e-KYC completed on the PM-KISAN portal?",
                questionHi="क्या आपका आधार नंबर पीएम-किसान पोर्टल पर ई-केवाईसी से लिंक है?",
                rationaleEn="Government DBT transfers require active Aadhaar payment bridge linkage.",
                rationaleHi="डीबीटी अनुदान के सीधे बैंक खाते में हस्तांतरण हेतु आधार ई-केवाईसी अनिवार्य है।",
                inputType="select",
                options=[
                    {"label": "Yes, e-KYC completed", "labelHi": "हाँ, ई-केवाईसी पूर्ण है", "value": "completed"},
                    {"label": "Pending / Needs help", "labelHi": "लंबित है / सहायता चाहिए", "value": "pending"},
                ],
            )
        )
    elif "scholarship" in category or "education" in category:
        questions.append(
            RegistrationQuestionItem(
                id="q-enrollment",
                fieldName="enrollmentStatus",
                questionEn="Are you currently enrolled in a recognized school, college, or polytechnic institution?",
                questionHi="क्या आप वर्तमान में किसी मान्यता प्राप्त विद्यालय, महाविद्यालय या संस्थान में नामांकित हैं?",
                rationaleEn="National scholarships verify bona fide student status through official institutional codes.",
                rationaleHi="छात्रवृत्ति हेतु मान्यता प्राप्त संस्थान में नियमित नामांकन आवश्यक है।",
                inputType="select",
                options=[
                    {"label": "Enrolled regular student", "labelHi": "हाँ, नियमित छात्र", "value": "enrolled"},
                    {"label": "Not currently enrolled", "labelHi": "नामांकित नहीं हैं", "value": "not_enrolled"},
                ],
            )
        )
    elif "housing" in category or "awas" in scheme_id:
        questions.append(
            RegistrationQuestionItem(
                id="q-pucca-house",
                fieldName="puccaHouseOwnership",
                questionEn="Does your family own a permanent concrete (pucca) house anywhere in India?",
                questionHi="क्या आपके परिवार के पास भारत में कहीं भी कोई पक्का मकान है?",
                rationaleEn="PMAY housing assistance is reserved exclusively for families without pucca dwelling units.",
                rationaleHi="आवास योजना का लाभ केवल उन परिवारों को मिलता है जिनके पास पक्का मकान नहीं है।",
                inputType="select",
                options=[
                    {"label": "No pucca house (Kutcha / rented)", "labelHi": "नहीं, कच्चा मकान या किराए पर", "value": "no_pucca_house"},
                    {"label": "Yes, own pucca house", "labelHi": "हाँ, पक्का मकान है", "value": "owns_pucca_house"},
                ],
            )
        )
    else:
        # Default scheme question based on required documents
        req_docs = scheme.required_documents or []
        doc_names = [d.get("label", "") for d in req_docs if d.get("label")]
        doc_summary = ", ".join(doc_names[:3]) if doc_names else "Identity and residence proof"
        questions.append(
            RegistrationQuestionItem(
                id="q-docs-availability",
                fieldName="documentsReadiness",
                questionEn=f"Do you have the necessary documents ready ({doc_summary}) for application verification?",
                questionHi=f"क्या आपके पास सत्यापन हेतु आवश्यक दस्तावेज़ ({doc_summary}) उपलब्ध हैं?",
                rationaleEn="Having verified documents prepared ensures rapid checkpoint completion.",
                rationaleHi="दस्तावेज़ पहले से तैयार होने पर आवेदन की प्रक्रिया निर्बाध रूप से पूरी होती है।",
                inputType="select",
                options=[
                    {"label": "All documents ready", "labelHi": "सभी दस्तावेज़ तैयार हैं", "value": "all_ready"},
                    {"label": "Some documents ready", "labelHi": "कुछ दस्तावेज़ तैयार हैं", "value": "partially_ready"},
                    {"label": "Need guidance", "labelHi": "मार्गदर्शन की आवश्यकता है", "value": "need_guidance"},
                ],
            )
        )

    # Missing profile demographics if not already confirmed
    if not user_demo.get("state") and scheme.state and scheme.state != "All India":
        questions.append(
            RegistrationQuestionItem(
                id="q-domicile-state",
                fieldName="domicileState",
                questionEn=f"Are you a permanent resident of {scheme.state}?",
                questionHi=f"क्या आप {scheme.state} के स्थायी निवासी हैं?",
                rationaleEn=f"This scheme is restricted to permanent residents of {scheme.state}.",
                rationaleHi=f"यह योजना केवल {scheme.state} के स्थायी निवासियों के लिए है।",
                inputType="select",
                options=[
                    {"label": f"Yes, resident of {scheme.state}", "labelHi": f"हाँ, {scheme.state} के निवासी हैं", "value": scheme.state},
                    {"label": "Other State", "labelHi": "अन्य राज्य", "value": "other"},
                ],
            )
        )

    return questions


@router.post(
    "/applications/initiate",
    response_model=ApiResponse[InitiateRegistrationResponse],
    summary="Initiate Scheme Registration Workflow",
)
async def initiate_registration(
    request: Request,
    payload: InitiateRegistrationRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[InitiateRegistrationResponse]:
    """Inspect scheme requirements, verify publication status, and provide tailored preparation questions."""
    enforce_owner_or_demo(payload.user_id, request)

    scheme = await db.get(SchemeRecord, payload.scheme_id)
    if not scheme:
        raise NotFoundException(
            code="SCHEME_NOT_FOUND",
            message=f"Scheme with ID '{payload.scheme_id}' was not found in knowledge store.",
        )

    if scheme.publication_status != "published":
        raise ValidationException(
            message=f"Cannot initiate registration for scheme '{payload.scheme_id}' because its status is '{scheme.publication_status}' (must be published)."
        )

    if scheme.is_synthetic_record:
        raise ValidationException(
            message="Cannot initiate registration for synthetic benchmark records."
        )

    # Check for existing application
    stmt = select(ApplicationRecord).where(
        ApplicationRecord.user_id == payload.user_id,
        ApplicationRecord.scheme_id == payload.scheme_id,
    )
    res = await db.execute(stmt)
    existing_app = res.scalars().first()

    if not existing_app:
        new_app_id = f"app-{uuid.uuid4().hex[:12]}"
        existing_app = ApplicationRecord(
            id=new_app_id,
            user_id=payload.user_id,
            scheme_id=scheme.id,
            scheme_title=scheme.title,
            current_status="collecting_information",
            status_label="Information Collection in Progress",
            status_description="Scheme-specific eligibility and application details are currently being collected.",
            last_status_sync_at=datetime.now(UTC),
            timeline=[
                {
                    "stepId": "prep_initiated",
                    "stepNumber": 1,
                    "title": "Application Preparation Initiated",
                    "description": "User agreed to prepare scheme details in Find My Yojna.",
                    "status": "in_progress",
                    "startedAt": datetime.now(UTC).isoformat(),
                }
            ],
            missing_requirements=[],
            confirmation_checkpoints={},
            preparation_status="collecting_information",
            collected_data={},
            notification_consent=False,
            is_synthetic_application=False,
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
        )
        db.add(existing_app)
        await db.commit()
        await db.refresh(existing_app)

    profile = await db.get(UserProfileRecord, payload.user_id)
    questions = _generate_scheme_questions(scheme, profile)
    official_source = dict(scheme.official_source or {})

    resp = InitiateRegistrationResponse(
        applicationId=existing_app.id,
        schemeId=scheme.id,
        schemeTitle=scheme.title,
        category=scheme.category,
        preparationStatus=existing_app.preparation_status or "collecting_information",
        questions=questions,
        requiredDocuments=scheme.required_documents or [],
        officialPortalUrl=official_source.get("officialPortalUrl"),
        existingApplication=ApplicationRecordResponse.model_validate(existing_app),
    )
    return ApiResponse.ok(resp)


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
        # Mark honest user-reported submission status
        record.current_status = "submitted_externally"
        record.status_label = "Submitted Externally (User Reported)"
        record.status_description = "Citizen reported submitting official application through government portal."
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


@router.put(
    "/applications/{application_id}/preparation",
    response_model=ApiResponse[ApplicationRecordResponse],
    summary="Update Application Preparation Progress",
)
async def update_preparation(
    request: Request,
    application_id: str,
    payload: UpdatePreparationRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[ApplicationRecordResponse]:
    """Save citizen responses to scheme-specific preparation questions."""
    stmt = select(ApplicationRecord).where(ApplicationRecord.id == application_id)
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="APPLICATION_NOT_FOUND",
            message=f"Application with ID '{application_id}' not found.",
        )

    enforce_owner_or_demo(record.user_id, request)

    now = datetime.now(UTC)
    data = dict(record.collected_data or {})
    data.update(payload.collected_data)
    record.collected_data = data
    flag_modified(record, "collected_data")

    if payload.preparation_status:
        record.preparation_status = payload.preparation_status

    record.updated_at = now
    await db.commit()
    await db.refresh(record)

    return ApiResponse.ok(ApplicationRecordResponse.model_validate(record))


@router.post(
    "/applications/{application_id}/confirm",
    response_model=ApiResponse[ApplicationRecordResponse],
    summary="Explicit Citizen Confirmation of Registration",
)
async def confirm_registration(
    request: Request,
    application_id: str,
    payload: ConfirmRegistrationRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[ApplicationRecordResponse]:
    """Persist explicit citizen agreement to track scheme and receive update notifications."""
    stmt = select(ApplicationRecord).where(ApplicationRecord.id == application_id)
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="APPLICATION_NOT_FOUND",
            message=f"Application with ID '{application_id}' not found.",
        )

    enforce_owner_or_demo(record.user_id, request)

    scheme = await db.get(SchemeRecord, record.scheme_id)
    now = datetime.now(UTC)

    record.registration_confirmed_at = now
    record.notification_consent = payload.notification_consent
    record.current_status = "tracked"
    record.status_label = "Tracking Active (In-App)"
    record.status_description = "Application preparation complete and registered for change notifications."
    record.preparation_status = "ready_for_review"

    if payload.collected_data:
        data = dict(record.collected_data or {})
        data.update(payload.collected_data)
        record.collected_data = data
        flag_modified(record, "collected_data")

    # Evaluate deterministic eligibility if user profile exists
    user_prof = await db.get(UserProfileRecord, record.user_id)
    if scheme and user_prof and user_prof.demographics:
        try:
            demo_obj = UserDemographics(**user_prof.demographics)
            match = evaluate_scheme(scheme, demo_obj, user_id=record.user_id)
            record.eligibility_assessment = match.model_dump()
            record.assessed_at = now
            record.missing_requirements = [m.model_dump() for m in match.missingInformation]
            flag_modified(record, "eligibility_assessment")
            flag_modified(record, "missing_requirements")
        except Exception as exc:  # noqa: BLE001
            record.eligibility_assessment = {"overallStatus": "evaluated", "details": str(exc)}

    # Add confirmation step to timeline
    timeline = list(record.timeline or [])
    timeline.append({
        "stepId": f"confirm-{int(now.timestamp())}",
        "stepNumber": len(timeline) + 1,
        "title": "Registration Confirmed by Citizen",
        "description": "Citizen explicitly authorized in-app scheme tracking and update notifications.",
        "status": "completed",
        "startedAt": now.isoformat(),
        "completedAt": now.isoformat(),
    })
    record.timeline = timeline
    flag_modified(record, "timeline")

    record.updated_at = now
    await db.commit()
    await db.refresh(record)

    return ApiResponse.ok(ApplicationRecordResponse.model_validate(record))


@router.post(
    "/applications/{application_id}/withdraw",
    response_model=ApiResponse[ApplicationRecordResponse],
    summary="Withdraw Scheme Tracking and Registration",
)
async def withdraw_registration(
    request: Request,
    application_id: str,
    payload: WithdrawRegistrationRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[ApplicationRecordResponse]:
    """Citizen withdrawal of scheme tracking intent."""
    stmt = select(ApplicationRecord).where(ApplicationRecord.id == application_id)
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="APPLICATION_NOT_FOUND",
            message=f"Application with ID '{application_id}' not found.",
        )

    enforce_owner_or_demo(record.user_id, request)

    now = datetime.now(UTC)
    withdrawal_reason = payload.get_reason()
    record.current_status = "withdrawn"
    record.status_label = "Tracking Withdrawn"
    record.status_description = f"Tracking withdrawn by citizen on {now.strftime('%d %b %Y')}. Future notifications halted."
    record.withdrawn_at = now
    record.cancellation_reason = withdrawal_reason
    record.notification_consent = False

    timeline = list(record.timeline or [])
    timeline.append({
        "stepId": f"withdraw-{int(now.timestamp())}",
        "stepNumber": len(timeline) + 1,
        "title": "Tracking Withdrawn",
        "description": withdrawal_reason,
        "status": "withdrawn",
        "startedAt": now.isoformat(),
        "completedAt": now.isoformat(),
    })
    record.timeline = timeline
    flag_modified(record, "timeline")

    record.updated_at = now
    await db.commit()
    await db.refresh(record)

    return ApiResponse.ok(ApplicationRecordResponse.model_validate(record))


@router.get(
    "/applications/{application_id}/assessment",
    response_model=ApiResponse[AssessmentResponse],
    summary="Get Scheme Eligibility Assessment",
)
async def get_assessment(
    request: Request,
    application_id: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[AssessmentResponse]:
    """Retrieve full deterministic eligibility evaluation, missing items, and caveats."""
    stmt = select(ApplicationRecord).where(ApplicationRecord.id == application_id)
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="APPLICATION_NOT_FOUND",
            message=f"Application with ID '{application_id}' not found.",
        )

    enforce_owner_or_demo(record.user_id, request)

    await db.get(SchemeRecord, record.scheme_id)
    assessment = dict(record.eligibility_assessment or {})

    caveats = [
        "In-app assessment is based strictly on your self-reported profile demographics.",
        "Official eligibility will be determined exclusively by the designated government authority upon statutory application submission.",
        "Find My Yojna does not guarantee scheme approval or benefit disbursement.",
    ]

    return ApiResponse.ok(
        AssessmentResponse(
            applicationId=record.id,
            schemeId=record.scheme_id,
            schemeTitle=record.scheme_title,
            overallStatus=assessment.get("overallStatus") or assessment.get("state") or "evaluated",
            confidenceScore=assessment.get("confidenceScore") or 90.0,
            assessedAt=record.assessed_at.isoformat() if record.assessed_at else record.updated_at.isoformat(),
            ruleEvaluations=assessment.get("ruleEvaluations") or assessment.get("evaluated_rules") or [],
            missingInformation=record.missing_requirements or assessment.get("missingInformation") or [],
            caveats=caveats,
        )
    )


@router.post(
    "/applications/{application_id}/reassess",
    response_model=ApiResponse[AssessmentResponse],
    summary="Reassess Eligibility Following Published Update",
)
async def reassess_application(
    request: Request,
    application_id: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[AssessmentResponse]:
    """Re-evaluate eligibility against latest published Knowledge Store scheme revision."""
    stmt = select(ApplicationRecord).where(ApplicationRecord.id == application_id)
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="APPLICATION_NOT_FOUND",
            message=f"Application with ID '{application_id}' not found.",
        )

    enforce_owner_or_demo(record.user_id, request)

    scheme = await db.get(SchemeRecord, record.scheme_id)
    if not scheme or scheme.publication_status != "published":
        raise ValidationException(message="Scheme is not published or no longer active in knowledge store.")

    user_prof = await db.get(UserProfileRecord, record.user_id)
    now = datetime.now(UTC)

    if user_prof and user_prof.demographics:
        demo_obj = UserDemographics(**user_prof.demographics)
        match = evaluate_scheme(scheme, demo_obj, user_id=record.user_id)
        record.eligibility_assessment = match.model_dump()
        record.assessed_at = now
        record.missing_requirements = [m.model_dump() for m in match.missingInformation]
        official = scheme.official_source or {}
        record.scheme_version_checked = official.get("version", 1)
        record.last_scheme_update_at = now
        flag_modified(record, "eligibility_assessment")
        flag_modified(record, "missing_requirements")

        timeline = list(record.timeline or [])
        timeline.append({
            "stepId": f"reassess-{int(now.timestamp())}",
            "stepNumber": len(timeline) + 1,
            "title": "Eligibility Reassessed",
            "description": f"Reassessed against scheme v{record.scheme_version_checked}: status is {match.state}.",
            "status": "completed",
            "startedAt": now.isoformat(),
            "completedAt": now.isoformat(),
        })
        record.timeline = timeline
        flag_modified(record, "timeline")

        record.updated_at = now
        await db.commit()
        await db.refresh(record)

    return await get_assessment(request, application_id, db)


@router.post(
    "/applications",
    response_model=ApiResponse[ApplicationRecordResponse],
    summary="Track or Demo-Register for a Scheme",
)
async def track_scheme(
    request: Request,
    payload: TrackSchemeRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[ApplicationRecordResponse]:
    """Enroll a scheme in citizen in-app tracking/demo registration without redundant confirmation."""
    enforce_owner_or_demo(payload.user_id, request)

    # 1. Resolve scheme in Knowledge Store
    scheme = await db.get(SchemeRecord, payload.scheme_id)
    if not scheme:
        raise NotFoundException(
            code="SCHEME_NOT_FOUND",
            message=f"Scheme with ID '{payload.scheme_id}' was not found in knowledge store.",
        )

    if scheme.publication_status != "published":
        raise ValidationException(
            message=f"Cannot register for scheme '{payload.scheme_id}' because its status is '{scheme.publication_status}' (must be published)."
        )

    if scheme.is_synthetic_record:
        raise ValidationException(
            message=f"Cannot register for scheme '{payload.scheme_id}' because synthetic test records cannot be tracked as real government schemes."
        )

    # 2. Ensure UserRecord exists
    user = await db.get(UserRecord, payload.user_id)
    if not user:
        user = UserRecord(id=payload.user_id, is_active=True)
        db.add(user)
        await db.flush()

    # 3. Deduplication check: return existing tracking record if already tracked
    existing_stmt = select(ApplicationRecord).where(
        ApplicationRecord.user_id == payload.user_id,
        ApplicationRecord.scheme_id == payload.scheme_id,
    )
    existing_res = await db.execute(existing_stmt)
    existing_app = existing_res.scalars().first()
    if existing_app:
        # If previously withdrawn, reactivate
        if existing_app.current_status == "withdrawn":
            existing_app.current_status = payload.status or "tracked"
            existing_app.withdrawn_at = None
            existing_app.cancellation_reason = None
            existing_app.notification_consent = payload.notification_consent
            existing_app.updated_at = datetime.now(UTC)
            await db.commit()
            await db.refresh(existing_app)

        resp = ApplicationRecordResponse.model_validate(existing_app)
        resp.is_already_tracked = True
        return ApiResponse.ok(resp)

    # 4. Create new persistent tracking record
    now = datetime.now(UTC)
    official_source = dict(scheme.official_source or {})
    current_version = official_source.get("version", 1)

    status_str = payload.status or "tracked"
    status_label_str = (
        "Demo Registered (In-App Tracking)"
        if status_str == "demo_registered"
        else "Tracking Active"
    )
    status_desc = (
        "Enrolled in Helios-Voice in-app tracking for published revisions and eligibility changes. "
        "(Honest Demo Status: Not an official statutory government submission)."
    )

    # Run deterministic eligibility assessment if profile exists
    eval_dict: dict[str, Any] = {}
    missing_reqs: list[dict[str, Any]] = []
    user_prof = await db.get(UserProfileRecord, payload.user_id)
    if user_prof and user_prof.demographics:
        try:
            demo_obj = UserDemographics(**user_prof.demographics)
            match = evaluate_scheme(scheme, demo_obj, user_id=payload.user_id)
            eval_dict = match.model_dump()
            missing_reqs = [m.model_dump() for m in match.missingInformation]
        except Exception:  # noqa: BLE001
            eval_dict = {"overallStatus": "evaluated"}

    app_id = f"app-{payload.user_id[:16]}-{scheme.id[:16]}-{uuid.uuid4().hex[:8]}"
    new_app = ApplicationRecord(
        id=app_id,
        user_id=payload.user_id,
        scheme_id=scheme.id,
        scheme_title=scheme.title,
        official_reference_number=f"DEMO-REF-{scheme.short_code or scheme.id.upper()[:8]}-{int(now.timestamp()) % 100000}",
        current_status=status_str,
        status_label=status_label_str,
        status_description=status_desc,
        last_status_sync_at=now,
        applied_at=now,
        official_tracking_url=official_source.get("officialPortalUrl"),
        nodal_office_address=official_source.get("departmentAuthority"),
        is_synthetic_application=scheme.is_synthetic_record,
        notification_consent=payload.notification_consent,
        registration_confirmed_at=now,
        eligibility_assessment=eval_dict,
        assessed_at=now if eval_dict else None,
        preparation_status="ready_for_review",
        collected_data=payload.collected_data,
        scheme_version_checked=current_version,
        last_scheme_update_at=now,
        confirmation_checkpoints={
            "registeredVia": payload.source,
            "publishedRevisionAtRegistration": current_version,
            "inAppTrackingActive": True,
            "isDemoEnrollment": True,
            "registeredAt": now.isoformat(),
        },
        timeline=[
            {
                "stepId": "track-step-1",
                "stepNumber": 1,
                "title": "In-App Demo Tracking Enrolled",
                "description": f"Citizen tracked scheme at Knowledge Store revision v{current_version}.",
                "status": "completed",
                "startedAt": now.isoformat(),
                "completedAt": now.isoformat(),
            }
        ],
        missing_requirements=missing_reqs,
    )

    db.add(new_app)
    await db.commit()
    await db.refresh(new_app)

    return ApiResponse.ok(ApplicationRecordResponse.model_validate(new_app))


@router.delete(
    "/applications/{application_id}",
    response_model=ApiResponse[UntrackResponse],
    summary="Remove In-App Scheme Tracking",
)
async def untrack_application(
    request: Request,
    application_id: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[UntrackResponse]:
    """Remove a scheme from citizen tracking and delete its tracking record."""
    stmt = select(ApplicationRecord).where(ApplicationRecord.id == application_id)
    result = await db.execute(stmt)
    record = result.scalars().first()

    if not record:
        raise NotFoundException(
            code="APPLICATION_NOT_FOUND",
            message=f"Tracked application with ID '{application_id}' not found.",
        )

    enforce_owner_or_demo(record.user_id, request)
    scheme_id = record.scheme_id

    await db.delete(record)
    await db.commit()

    return ApiResponse.ok(
        UntrackResponse(
            success=True,
            untracked_application_id=application_id,
            scheme_id=scheme_id,
        )
    )
