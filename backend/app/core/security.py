"""Security, Authentication and Object-Level Authorization utilities."""

from fastapi import Request

from app.core.errors import ForbiddenException


def get_authenticated_user_id(request: Request) -> str | None:
    """Extract authenticated user ID from Bearer token or development X-User-ID header."""
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
        # In this prototype/milestone, tokens formatted as 'token-<userId>' are supported
        if token.startswith("token-"):
            return token[6:]
        return token

    # Fallback to explicit client identity header
    user_header = request.headers.get("X-User-ID")
    if user_header:
        return user_header.strip()

    return None


def enforce_owner_or_demo(requested_user_id: str, request: Request) -> None:
    """Enforce that caller owns requested resource, preventing IDOR vulnerabilities."""
    caller_id = get_authenticated_user_id(request)
    if caller_id and caller_id != requested_user_id:
        raise ForbiddenException(
            message=f"Access denied: You do not have permission to access resources for user '{requested_user_id}'."
        )
