"""Pydantic schemas for User Profile, Demographics, and Consent."""

from typing import Any

from pydantic import BaseModel, Field


class UserDemographics(BaseModel):
    age: int | None = None
    gender: str | None = None
    state: str = Field(default="All India")
    district: str | None = None
    areaType: str | None = None
    occupation: str = Field(default="other")
    annualIncomeBracket: str = Field(default="below_1_lakh")
    socialCategory: str | None = None
    isPersonWithDisability: bool | None = False
    disabilityPercentage: float | None = None
    isStudent: bool | None = False
    highestEducationLevel: str | None = None
    maritalStatus: str | None = None
    landHolding: str | None = None
    hasMinorChildren: bool | None = False
    minorChildrenCount: int | None = 0


class NotificationPreferences(BaseModel):
    enableInApp: bool = True
    enableEmail: bool = False
    enableSms: bool = True
    frequency: str = "immediate"
    notifyOnDeadlineApproaching: bool = True
    notifyOnSchemeUpdate: bool = True
    notifyOnStatusChange: bool = True
    notifyOnSecurityAlert: bool = True


class ConsentRecord(BaseModel):
    model_config = {"extra": "allow"}
    hasConsentedToEligibilityMatching: bool = True
    hasConsentedToDocumentAnalysis: bool = True
    hasConsentedToAnonymousAnalytics: bool = False
    allowDataRetentionForContinuousMatching: bool = True
    consentTimestamp: str | None = None
    consentVersion: str = "1.2.0"


class UserProfile(BaseModel):
    id: str
    displayName: str
    email: str | None = None
    phoneNumberMasked: str | None = None
    demographics: UserDemographics = Field(default_factory=UserDemographics)
    preferredLanguage: str = "en"
    notificationPreferences: NotificationPreferences = Field(default_factory=NotificationPreferences)
    consent: ConsentRecord
    createdAt: str
    updatedAt: str
    isSyntheticDemoProfile: bool = False


class ProfileUpdate(BaseModel):
    model_config = {"extra": "allow"}
    displayName: str | None = None
    email: str | None = None
    phoneNumberMasked: str | None = None
    state: str | None = None
    age: int | None = None
    occupation: str | None = None
    incomeBracket: str | None = None
    casteCategory: str | None = None
    educationLevel: str | None = None
    demographics: dict[str, Any] | None = None
    preferredLanguage: str | None = None
    notificationPreferences: dict[str, Any] | None = None
