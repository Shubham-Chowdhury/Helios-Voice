"""RAG (Retrieval-Augmented Generation) Knowledge & Assistant Package."""

from app.services.rag.embeddings import (
    BaseEmbeddingProvider,
    DeterministicSemanticEmbedder,
    get_default_embedder,
)
from app.services.rag.generator import GroundedRAGGenerator
from app.services.rag.pipeline import IngestionPipeline, IngestionSummary
from app.services.rag.processor import clean_text, compute_sha256, semantic_chunk_document
from app.services.rag.retriever import HybridRetriever, RetrievalResult

__all__ = [
    "BaseEmbeddingProvider",
    "DeterministicSemanticEmbedder",
    "GroundedRAGGenerator",
    "HybridRetriever",
    "IngestionPipeline",
    "IngestionSummary",
    "RetrievalResult",
    "clean_text",
    "compute_sha256",
    "get_default_embedder",
    "semantic_chunk_document",
]
