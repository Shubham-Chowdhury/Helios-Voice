"""Nova Assistant API Endpoints."""

from fastapi import APIRouter

from app.core.response import ApiResponse
from app.schemas.nova import NovaChatRequest, NovaChatResponse
from app.services.nova_service import process_nova_query

router = APIRouter()


@router.post(
    "/chat",
    response_model=ApiResponse[NovaChatResponse],
    summary="Nova Welfare Assistant Query",
)
async def chat_with_nova(
    payload: NovaChatRequest,
) -> ApiResponse[NovaChatResponse]:
    """Process citizen welfare query with strict boundary enforcement and official citations."""
    response = process_nova_query(payload.message)
    return ApiResponse.ok(response)
