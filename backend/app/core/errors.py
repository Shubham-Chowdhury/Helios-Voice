"""Domain Exceptions and Global Exception Handlers."""

from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.response import ApiResponse


class HeliosException(Exception):
    def __init__(
        self,
        code: str,
        message: str,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        details: Any | None = None,
    ):
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details
        super().__init__(message)


class NotFoundException(HeliosException):
    def __init__(self, code: str, message: str, details: Any | None = None):
        super().__init__(
            code=code,
            message=message,
            status_code=status.HTTP_404_NOT_FOUND,
            details=details,
        )


class ForbiddenException(HeliosException):
    def __init__(
        self, message: str = "Access denied to requested resource.", details: Any | None = None
    ):
        super().__init__(
            code="FORBIDDEN",
            message=message,
            status_code=status.HTTP_403_FORBIDDEN,
            details=details,
        )


class UnauthenticatedException(HeliosException):
    def __init__(
        self,
        message: str = "Authentication credentials missing or invalid.",
        details: Any | None = None,
    ):
        super().__init__(
            code="UNAUTHENTICATED",
            message=message,
            status_code=status.HTTP_401_UNAUTHORIZED,
            details=details,
        )


class ValidationException(HeliosException):
    def __init__(
        self, message: str = "Request parameters failed validation.", details: Any | None = None
    ):
        super().__init__(
            code="VALIDATION_ERROR",
            message=message,
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            details=details,
        )


class SSRFBlockedException(HeliosException):
    def __init__(
        self,
        message: str = "Destination URL resolves to restricted or non-public network.",
        details: Any | None = None,
    ):
        super().__init__(
            code="SSRF_BLOCKED",
            message=message,
            status_code=status.HTTP_400_BAD_REQUEST,
            details=details,
        )


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(HeliosException)
    async def helios_exception_handler(request: Request, exc: HeliosException):
        envelope = ApiResponse.fail(
            code=exc.code,
            message=exc.message,
            status=exc.status_code,
            details=exc.details,
            path=str(request.url.path),
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=envelope.model_dump(),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        envelope = ApiResponse.fail(
            code="VALIDATION_ERROR",
            message="Request input schema validation failed.",
            status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            details=exc.errors(),
            path=str(request.url.path),
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=envelope.model_dump(),
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        code = f"HTTP_{exc.status_code}"
        if exc.status_code == 404:
            code = "NOT_FOUND"
        elif exc.status_code == 403:
            code = "FORBIDDEN"
        elif exc.status_code == 401:
            code = "UNAUTHENTICATED"
        elif exc.status_code == 429:
            code = "RATE_LIMITED"

        envelope = ApiResponse.fail(
            code=code,
            message=str(exc.detail),
            status=exc.status_code,
            path=str(request.url.path),
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=envelope.model_dump(),
        )

    @app.exception_handler(Exception)
    async def general_exception_handler(request: Request, exc: Exception):
        envelope = ApiResponse.fail(
            code="INTERNAL_SERVER_ERROR",
            message="An unexpected server error occurred. Please try again later.",
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            path=str(request.url.path),
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=envelope.model_dump(),
        )
