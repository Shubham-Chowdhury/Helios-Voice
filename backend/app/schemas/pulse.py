"""Pydantic schemas for Pulse Scheme Updates (Pulse feature)."""

from pydantic import BaseModel, Field


class PulseDetailedDiff(BaseModel):
    fieldChanged: str
    previousValue: str
    newValue: str


class PulseSchemeUpdate(BaseModel):
    id: str
    schemeId: str
    schemeTitle: str
    changeType: str
    headline: str
    changeSummary: str
    detailedDiff: list[PulseDetailedDiff] = Field(default_factory=list)
    impactLevel: str = "medium"
    sourceTimestamp: str
    officialGazetteRef: str | None = None
    officialSourceUrl: str
    effectiveDate: str
    isSyntheticUpdate: bool = False
