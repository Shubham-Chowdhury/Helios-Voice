"""Pydantic Schemas for Nova Welfare Assistant."""

from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ChatMessage(BaseModel):
    role: str
    content: str


class NovaChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="Citizen inquiry or prompt")
    history: list[ChatMessage] | None = Field(default=None, description="Previous conversation turns")
    context: dict[str, Any] | None = Field(default=None, description="Optional citizen profile context")


class NovaSuggestedAction(BaseModel):
    label: str
    target_uri: str = Field(..., serialization_alias="targetUri")
    action_type: str = Field(default="link", serialization_alias="actionType")


class NovaChatResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    reply: str
    citations: list[str]
    suggested_actions: list[NovaSuggestedAction] = Field(
        default_factory=list, serialization_alias="suggestedActions"
    )
    is_refusal: bool = Field(default=False, serialization_alias="isRefusal")
    refusal_reason: str | None = Field(default=None, serialization_alias="refusalReason")
