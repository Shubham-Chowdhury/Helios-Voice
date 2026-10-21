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


class ConfirmCheckpointRequest(BaseModel):
    checkpoint: Literal[
        "hasUserConfirmedSubmission",
        "hasUserConfirmedApproval",
        "hasUserConfirmedDisbursement",
    ]
