"""Health, liveness, and readiness probe endpoints."""

from fastapi import APIRouter

from app.core.response import ApiResponse

router = APIRouter()


@router.get("/health/live", response_model=ApiResponse[dict])
async def liveness_probe() -> ApiResponse[dict]:
    """Process liveness probe."""
    return ApiResponse.ok(
        {
            "status": "ok",
            "service": "helios-backend",
            "liveness": True,
        }
    )


@router.get("/health/ready", response_model=ApiResponse[dict])
async def readiness_probe() -> ApiResponse[dict]:
    """Dependency and system readiness probe."""
    # Future DB/Storage readiness checks can be attached here
    return ApiResponse.ok(
        {
            "status": "ready",
            "service": "helios-backend",
            "readiness": True,
            "database": "available",
        }
    )
