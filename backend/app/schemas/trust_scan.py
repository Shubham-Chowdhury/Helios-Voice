"""Pydantic schemas for TrustScan (Verification feature)."""

from pydantic import BaseModel, Field


class TrustEvidenceItem(BaseModel):
    id: str
    category: str
    findingTitle: str
    detail: str
    isPositive: bool
    riskLevel: str  # none | low | medium | high | critical
    sourceUrl: str | None = None


class ConfirmedClaimItem(BaseModel):
    claim: str
    officialFact: str
    isAccurate: bool
    citation: str | None = None


class VerificationConflict(BaseModel):
    item: str
    submittedClaim: str
    officialGazetteFact: str
    severity: str  # moderate | severe
    explanation: str


class SafeNextStep(BaseModel):
    stepNumber: int
    guidanceText: str
    isCriticalWarning: bool = False
    officialDestinationUrl: str | None = None


class SchemeVerificationReport(BaseModel):
    id: str
    targetQueryOrUrl: str
    associatedSchemeId: str | None = None
    overallState: str  # officially_confirmed | suspicious_needs_verification | unable_to_verify | confirmed_fraudulent
    safetyScore: float = Field(ge=0.0, le=100.0)
    executiveSummary: str
    evidence: list[TrustEvidenceItem] = Field(default_factory=list)
    confirmedClaims: list[ConfirmedClaimItem] = Field(default_factory=list)
    conflicts: list[VerificationConflict] = Field(default_factory=list)
    unknowns: list[str] = Field(default_factory=list)
    officialSources: list[str] = Field(default_factory=list)
    safeNextSteps: list[SafeNextStep] = Field(default_factory=list)
    verifiedAt: str
    analyzerVersion: str = "1.9.4-sec"
    isSyntheticReport: bool = False


class VerifyTargetRequest(BaseModel):
    target: str | None = None
    content: str | None = None
    type: str | None = None

    def get_query(self) -> str:
        return (self.target or self.content or "").strip()
