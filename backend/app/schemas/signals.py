"""Pydantic Schemas for Signals Notifications."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SignalNotificationResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)

    id: str
    user_id: str = Field(..., serialization_alias="userId")
    category: str
    priority: str
    title: str
    message: str
    related_scheme_id: str | None = Field(default=None, serialization_alias="relatedSchemeId")
    related_application_id: str | None = Field(default=None, serialization_alias="relatedApplicationId")
    action_target_uri: str | None = Field(default=None, serialization_alias="actionTargetUri")
    action_label: str | None = Field(default=None, serialization_alias="actionLabel")
    is_read: bool = Field(..., serialization_alias="isRead")
    read_at: datetime | None = Field(default=None, serialization_alias="readAt")
    delivery_status: str = Field(..., serialization_alias="deliveryStatus")
    delivered_at: datetime | None = Field(default=None, serialization_alias="deliveredAt")
    created_at: datetime = Field(..., serialization_alias="createdAt")
    expires_at: datetime | None = Field(default=None, serialization_alias="expiresAt")
    is_synthetic_notification: bool = Field(default=False, serialization_alias="isSyntheticNotification")


class MarkAllAsReadRequest(BaseModel):
    user_id: str = Field(..., alias="userId")

    model_config = ConfigDict(populate_by_name=True)
