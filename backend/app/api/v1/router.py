"""API v1 master router aggregating domain endpoints."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin_knowledge,
    health,
    matching,
    nova,
    pipeline,
    profiles,
    pulse,
    schemes,
    signals,
    track,
    trust_scan,
    vault,
)

api_v1_router = APIRouter()

# Register domain endpoints
api_v1_router.include_router(health.router, tags=["Health"])
api_v1_router.include_router(admin_knowledge.router, tags=["Admin Knowledge Management"])
api_v1_router.include_router(profiles.router, tags=["Profiles"])
api_v1_router.include_router(schemes.router, tags=["Discover Schemes"])
api_v1_router.include_router(matching.router, tags=["Eligibility Matching"])
api_v1_router.include_router(trust_scan.router, tags=["TrustScan Verification"])
api_v1_router.include_router(vault.router, tags=["Document Vault"])
api_v1_router.include_router(pulse.router, tags=["Pulse Monitoring"])
api_v1_router.include_router(signals.router, prefix="/signals", tags=["Signals Notifications"])
api_v1_router.include_router(track.router, prefix="/track", tags=["Track Applications"])
api_v1_router.include_router(nova.router, prefix="/nova", tags=["Nova Welfare Assistant"])
api_v1_router.include_router(pipeline.router, tags=["Automation Pipeline"])
