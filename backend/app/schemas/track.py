"""Pydantic Schemas for Application Tracking (Track Feature)."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class TimelineStep(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    step_id: str = Field(..., alias="stepId")
    step_number: int = Field(..., alias="stepNumber")
    title: str
    description: str
    status: str
    started_at: datetime | str | None = Field(default=None, alias="startedAt")
    completed_at: datetime | str | None = Field(default=None, alias="completedAt")
    officer_remarks: str | None = Field(default=None, alias="officerRemarks")
    action_required_by_citizen: str | None = Field(default=None, alias="actionRequiredByCitizen")


class MissingRequirement(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    requirement_name: str = Field(..., alias="requirementName")
    category: str
    description: str
    resolution_guidance: str = Field(..., alias="resolutionGuidance")
    is_blocking: bool = Field(..., alias="isBlocking")
    resolved_at: datetime | str | None = Field(default=None, alias="resolvedAt")


class UserConfirmationCheckpoints(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    has_user_confirmed_submission: bool = Field(default=False, alias="hasUserConfirmedSubmission")
    submission_confirmed_at: datetime | str | None = Field(default=None, alias="submissionConfirmedAt")
    has_user_confirmed_approval: bool = Field(default=False, alias="hasUserConfirmedApproval")
    approval_confirmed_at: datetime | str | None = Field(default=None, alias="approvalConfirmedAt")
    has_user_confirmed_disbursement: bool = Field(default=False, alias="hasUserConfirmedDisbursement")
    disbursement_confirmed_at: datetime | str | None = Field(default=None, alias="disbursementConfirmedAt")


class ApplicationRecordResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)

    id: str
    user_id: str = Field(..., serialization_alias="userId")
    scheme_id: str = Field(..., serialization_alias="schemeId")
    scheme_title: str = Field(..., serialization_alias="schemeTitle")
    official_reference_number: str | None = Field(default=None, serialization_alias="officialReferenceNumber")
    current_status: str = Field(..., serialization_alias="currentStatus")
    status_label: str = Field(..., serialization_alias="statusLabel")
    status_description: str = Field(..., serialization_alias="statusDescription")
    last_status_sync_at: datetime | str = Field(..., serialization_alias="lastStatusSyncAt")
    timeline: list[dict[str, Any]] = Field(default_factory=list)
    missing_requirements: list[dict[str, Any]] = Field(default_factory=list, serialization_alias="missingRequirements")
    confirmation_checkpoints: dict[str, Any] = Field(default_factory=dict, serialization_alias="confirmationCheckpoints")
    official_tracking_url: str | None = Field(default=None, serialization_alias="officialTrackingUrl")
    nodal_office_address: str | None = Field(default=None, serialization_alias="nodalOfficeAddress")
    helpline_phone: str | None = Field(default=None, serialization_alias="helplinePhone")
    applied_at: datetime | str | None = Field(default=None, serialization_alias="appliedAt")
    created_at: datetime | str = Field(..., serialization_alias="createdAt")
    updated_at: datetime | str = Field(..., serialization_alias="updatedAt")
    is_synthetic_application: bool = Field(default=False, serialization_alias="isSyntheticApplication")
    is_already_tracked: bool = Field(default=False, serialization_alias="isAlreadyTracked")

    # Enriched Registration & Assessment Fields
    notification_consent: bool = Field(default=True, serialization_alias="notificationConsent")
    registration_confirmed_at: datetime | str | None = Field(default=None, serialization_alias="registrationConfirmedAt")
    eligibility_assessment: dict[str, Any] | None = Field(default=None, serialization_alias="eligibilityAssessment")
    assessed_at: datetime | str | None = Field(default=None, serialization_alias="assessedAt")
    preparation_status: str | None = Field(default="ready_for_review", serialization_alias="preparationStatus")
    collected_data: dict[str, Any] | None = Field(default=None, serialization_alias="collectedData")
    scheme_version_checked: int | None = Field(default=1, serialization_alias="schemeVersionChecked")
    last_scheme_update_at: datetime | str | None = Field(default=None, serialization_alias="lastSchemeUpdateAt")
    withdrawn_at: datetime | str | None = Field(default=None, serialization_alias="withdrawnAt")
    cancellation_reason: str | None = Field(default=None, serialization_alias="cancellationReason")


class ConfirmCheckpointRequest(BaseModel):
    checkpoint: Literal[
        "hasUserConfirmedSubmission",
        "hasUserConfirmedApproval",
        "hasUserConfirmedDisbursement",
    ]


VALID_REGISTRATION_STATUSES = Literal[
    "interested",
    "collecting_information",
    "ready_for_review",
    "tracked",
    "application_in_progress",
    "submitted_externally",
    "approved",
    "rejected",
    "withdrawn",
    "demo_registered",
    "tracking",
    "application_started",
]


class TrackSchemeRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    user_id: str = Field(..., alias="userId")
    scheme_id: str = Field(..., alias="schemeId")
    status: VALID_REGISTRATION_STATUSES = Field(default="tracked")
    source: Literal["voice", "text_chat", "ui_click"] = Field(default="voice")
    notification_consent: bool = Field(default=True, alias="notificationConsent")
    collected_data: dict[str, Any] = Field(default_factory=dict, alias="collectedData")


class InitiateRegistrationRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    user_id: str = Field(..., alias="userId")
    scheme_id: str = Field(..., alias="schemeId")


class RegistrationQuestionItem(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    field_name: str = Field(..., alias="fieldName")
    question_en: str = Field(..., alias="questionEn")
    question_hi: str = Field(..., alias="questionHi")
    rationale_en: str = Field(..., alias="rationaleEn")
    rationale_hi: str = Field(..., alias="rationaleHi")
    input_type: str = Field(default="text", alias="inputType")
    options: list[dict[str, str]] = Field(default_factory=list)



class InitiateRegistrationResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    application_id: str = Field(..., alias="applicationId")
    scheme_id: str = Field(..., alias="schemeId")
    scheme_title: str = Field(..., alias="schemeTitle")
    category: str
    preparation_status: str = Field(default="collecting_information", alias="preparationStatus")
    questions: list[RegistrationQuestionItem] = Field(default_factory=list)
    required_documents: list[dict[str, Any]] = Field(default_factory=list, alias="requiredDocuments")
    official_portal_url: str | None = Field(default=None, alias="officialPortalUrl")
    existing_application: ApplicationRecordResponse | None = Field(default=None, alias="existingApplication")


class UpdatePreparationRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    collected_data: dict[str, Any] = Field(default_factory=dict, alias="collectedData")
    preparation_status: str | None = Field(default=None, alias="preparationStatus")


class ConfirmRegistrationRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    notification_consent: bool = Field(default=True, alias="notificationConsent")
    collected_data: dict[str, Any] = Field(default_factory=dict, alias="collectedData")


class WithdrawRegistrationRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    reason: str | None = Field(default=None, alias="reason")
    cancellation_reason: str | None = Field(default=None, alias="cancellationReason")

    def get_reason(self) -> str:
        return self.cancellation_reason or self.reason or "Citizen requested withdrawal"


class AssessmentResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    application_id: str = Field(..., alias="applicationId")
    scheme_id: str = Field(..., alias="schemeId")
    scheme_title: str = Field(..., alias="schemeTitle")
    overall_status: str = Field(..., alias="overallStatus")
    confidence_score: float = Field(..., alias="confidenceScore")
    assessed_at: str = Field(..., alias="assessedAt")
    rule_evaluations: list[dict[str, Any]] = Field(default_factory=list, alias="ruleEvaluations")
    missing_information: list[dict[str, Any]] = Field(default_factory=list, alias="missingInformation")
    caveats: list[str] = Field(default_factory=list)


class UntrackResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    success: bool
    untracked_application_id: str = Field(..., alias="untrackedApplicationId")
    scheme_id: str = Field(..., alias="schemeId")
