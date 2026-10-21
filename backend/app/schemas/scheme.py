"""Pydantic schemas for Government Schemes (Discover feature)."""

from typing import Any

from pydantic import BaseModel, Field


class SchemeBenefit(BaseModel):
    type: str
    title: str
    summary: str
    amountInInr: float | None = None
    maxAmountInInr: float | None = None
    disbursementFrequency: str | None = None
    nonMonetaryPerks: list[str] | None = None


class EligibilityCriterionRule(BaseModel):
    criterionId: str
    field: str
    label: str
    description: str
    operator: str
    expectedValue: Any
    isMandatory: bool = True
    citationNotice: str | None = None


class RequiredDocumentSpec(BaseModel):
    documentType: str
    label: str
    description: str
    isMandatory: bool = True
    acceptableFormats: list[str] | None = None
    alternativeAllowed: bool | None = False
    alternativeOptions: list[str] | None = None


class SchemeDeadlineInfo(BaseModel):
    hasDeadline: bool = False
    applicationDeadline: str | None = None
    isOngoing: bool = True
    fiscalYear: str | None = None
    nextBatchDate: str | None = None
    deadlineNotice: str | None = None


class OfficialSourceMetadata(BaseModel):
    departmentAuthority: str
    ministryName: str
    officialPortalUrl: str
    applicationUrl: str | None = None
    guidelinesPdfUrl: str | None = None
    lastVerifiedDate: str
    gazetteCitation: str | None = None
    nodalContactNumber: str | None = None
    nodalEmail: str | None = None


class YojnaScheme(BaseModel):
    id: str
    slug: str
    title: str
    shortCode: str | None = None
    tagline: str
    summary: str
    detailedDescription: str
    category: str
    jurisdiction: str
    state: str | None = None
    targetAudience: list[str] = Field(default_factory=list)
    benefits: list[dict[str, Any]] = Field(default_factory=list)
    eligibilityRules: list[dict[str, Any]] = Field(default_factory=list)
    requiredDocuments: list[dict[str, Any]] = Field(default_factory=list)
    deadlineInfo: dict[str, Any] = Field(default_factory=dict)
    officialSource: dict[str, Any] = Field(default_factory=dict)
    tags: list[str] = Field(default_factory=list)
    isFeatured: bool = False
    popularityScore: float = 0.0
    publishedAt: str
    updatedAt: str
    isSyntheticRecord: bool = False
