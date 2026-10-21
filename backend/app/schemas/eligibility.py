"""Pydantic schemas for Eligibility Matching (Match feature)."""

from typing import Any

from pydantic import BaseModel, Field

from app.schemas.profile import UserDemographics


class CriteriaEvaluationItem(BaseModel):
    criterionId: str
    criterionLabel: str
    expectedCondition: str
    userProvidedValue: Any = None
    status: str  # passed | failed | unknown | waived
    explanation: str
    sourceReferenceNotice: str | None = None
    isMandatory: bool = True


class MissingInformationItem(BaseModel):
    fieldKey: str
    fieldLabel: str
    promptQuestion: str
    whyNeeded: str
    suggestedInputType: str = "select"  # select | number | boolean | text | document_upload
    impactOnMatch: str = "high"  # high | medium | low


class SchemeEligibilityMatch(BaseModel):
    schemeId: str
    schemeTitle: str
    userId: str | None = None
    state: str  # eligible | potentially_eligible | ineligible | insufficient_information
    confidenceScore: float = Field(ge=0.0, le=100.0)
    summaryReasons: list[str] = Field(default_factory=list)
    evaluatedCriteria: list[CriteriaEvaluationItem] = Field(default_factory=list)
    missingInformation: list[MissingInformationItem] = Field(default_factory=list)
    estimatedBenefitSummary: str | None = None
    officialRuleReference: str | None = None
    recommendedAction: str
    evaluatedAt: str
    engineVersion: str = "2.4.0-determ-rule"
    isSyntheticEvaluation: bool = False


class EvaluateSingleRequest(BaseModel):
    demographics: UserDemographics


class EvaluateBatchRequest(BaseModel):
    scheme_ids: list[str]
    demographics: UserDemographics
