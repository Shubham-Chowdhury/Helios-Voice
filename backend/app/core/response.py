"""Canonical API Response Envelopes matching Frontend contracts (api-response.ts)."""

import uuid
from datetime import UTC, datetime
from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


def current_utc_iso() -> str:
    return datetime.now(UTC).isoformat()


def new_request_id() -> str:
    return f"req-{uuid.uuid4().hex[:12]}"


class ApiResponseMetadata(BaseModel):
    requestId: str = Field(default_factory=new_request_id)
    timestamp: str = Field(default_factory=current_utc_iso)
    processingTimeMs: float | None = None
    apiVersion: str = "v1"


class ApiError(BaseModel):
    code: str
    message: str
    details: Any | None = None
    timestamp: str = Field(default_factory=current_utc_iso)
    path: str | None = None
    status: int | None = None


class ApiResponse(BaseModel, Generic[T]):
    success: bool
    data: T | None = None
    error: ApiError | None = None
    meta: ApiResponseMetadata | None = Field(default_factory=ApiResponseMetadata)

    @classmethod
    def ok(
        cls, data: T, request_id: str | None = None, processing_time_ms: float | None = None
    ) -> "ApiResponse[T]":
        meta = ApiResponseMetadata(
            requestId=request_id or new_request_id(),
            timestamp=current_utc_iso(),
            processingTimeMs=processing_time_ms,
            apiVersion="v1",
        )
        return cls(success=True, data=data, error=None, meta=meta)

    @classmethod
    def fail(
        cls,
        code: str,
        message: str,
        status: int = 400,
        details: Any | None = None,
        path: str | None = None,
        request_id: str | None = None,
    ) -> "ApiResponse[T]":
        err = ApiError(
            code=code,
            message=message,
            status=status,
            details=details,
            path=path,
            timestamp=current_utc_iso(),
        )
        meta = ApiResponseMetadata(
            requestId=request_id or new_request_id(),
            timestamp=current_utc_iso(),
            apiVersion="v1",
        )
        return cls(success=False, data=None, error=err, meta=meta)


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    pageSize: int
    totalPages: int
    hasNext: bool
    hasPrev: bool
