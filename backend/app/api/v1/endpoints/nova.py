"""Nova Assistant & RAG Knowledge API Endpoints."""

from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.response import ApiResponse
from app.db.session import get_db
from app.schemas.nova import NovaChatRequest, NovaChatResponse
from app.services.rag.generator import GroundedRAGGenerator
from app.services.rag.pipeline import IngestionPipeline
from app.services.rag.retriever import HybridRetriever

router = APIRouter()


@router.post(
    "/chat",
    response_model=ApiResponse[NovaChatResponse],
    summary="Nova Welfare Assistant Query (RAG Grounded)",
)
async def chat_with_nova(
    payload: NovaChatRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[NovaChatResponse]:
    """Process citizen welfare query with hybrid vector retrieval, strict boundary enforcement, and traceable citations."""
    generator = GroundedRAGGenerator()
    response = await generator.answer_query(
        session=db,
        query=payload.message,
    )
    return ApiResponse.ok(response)


@router.get(
    "/provider/status",
    response_model=ApiResponse[dict[str, Any]],
    summary="Safely Inspect Active LLM Provider Configuration and Connectivity",
)
async def check_provider_status() -> ApiResponse[dict[str, Any]]:
    """Safe check of active LLM provider (GroqCloud) status with masked key (never leaks secret)."""
    from app.services.llm.groq_provider import GroqProvider

    provider = GroqProvider()
    status_info = await provider.verify_connectivity()
    return ApiResponse.ok(status_info)


@router.get(
    "/groq/status",
    response_model=ApiResponse[dict[str, Any]],
    summary="Safely Inspect GroqCloud Provider Configuration and Connectivity",
)
async def check_groq_status() -> ApiResponse[dict[str, Any]]:
    """Safe check of GroqCloud LLM provider status with masked key (never leaks secret)."""
    from app.services.llm.groq_provider import GroqProvider

    provider = GroqProvider()
    status_info = await provider.verify_connectivity()
    return ApiResponse.ok(status_info)


@router.get(
    "/gemini/status",
    response_model=ApiResponse[dict[str, Any]],
    summary="Safely Inspect Gemini Provider Configuration and Connectivity",
)
async def check_gemini_status() -> ApiResponse[dict[str, Any]]:
    """Safe check of external Gemini LLM status with masked key (never leaks secret)."""
    from app.services.llm.gemini_provider import GeminiProvider

    provider = GeminiProvider()
    status_info = await provider.verify_connectivity()
    return ApiResponse.ok(status_info)



@router.post(
    "/rag/ingest",
    response_model=ApiResponse[dict[str, Any]],
    summary="Trigger Authoritative Welfare Ingestion & Vector Indexing",
)
async def trigger_rag_ingestion(
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[dict[str, Any]]:
    """Ingest published welfare schemes from our authoritative knowledge database with SHA-256 change detection."""
    pipeline = IngestionPipeline()
    summary = await pipeline.run_pipeline(db, auto_commit=True)
    return ApiResponse.ok({
        "totalSources": summary.total_sources,
        "totalDocumentsProcessed": summary.total_documents_processed,
        "createdDocuments": summary.created_documents,
        "updatedDocuments": summary.updated_documents,
        "unchangedDocuments": summary.unchanged_documents,
        "totalChunksIndexed": summary.total_chunks_indexed,
        "sourceBreakdown": summary.source_breakdown,
        "errors": summary.errors,
    })


@router.get(
    "/rag/search",
    response_model=ApiResponse[list[dict[str, Any]]],
    summary="Hybrid Vector and Keyword Evidence Search",
)
async def search_rag_evidence(
    q: str = Query(..., min_length=2, description="Citizen inquiry or keywords"),
    category: str | None = Query(None, description="Optional scheme category filter"),
    state: str | None = Query(None, description="Optional state filter"),
    top_k: int = Query(5, ge=1, le=20, description="Maximum evidence chunks"),
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[list[dict[str, Any]]]:
    """Raw hybrid retrieval inspection returning dense and lexical RRF scored chunks with provenance."""
    retriever = HybridRetriever()
    results = await retriever.search(
        session=db,
        query=q,
        category=category,
        state=state,
        top_k=top_k,
    )
    data = [
        {
            "chunkId": r.chunk_id,
            "documentId": r.document_id,
            "schemeTitle": r.scheme_title,
            "sectionTitle": r.section_title,
            "chunkText": r.chunk_text,
            "sourceName": r.source_name,
            "sourceUrl": r.source_url,
            "denseScore": r.dense_score,
            "lexicalScore": r.lexical_score,
            "rrfScore": r.rrf_score,
            "metadata": r.metadata,
        }
        for r in results
    ]
    return ApiResponse.ok(data)
