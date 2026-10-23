"""Hybrid Keyword and Dense Semantic Retriever with Reciprocal Rank Fusion."""

import re
from dataclasses import dataclass

import numpy as np
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.rag import RAGChunkRecord, RAGDocumentRecord
from app.services.rag.embeddings import BaseEmbeddingProvider, get_default_embedder


@dataclass
class RetrievalResult:
    chunk_id: str
    document_id: str
    scheme_title: str
    section_title: str
    chunk_text: str
    source_name: str
    source_url: str
    dense_score: float
    lexical_score: float
    rrf_score: float
    metadata: dict


STOPWORDS = {
    "a", "about", "all", "also", "an", "and", "any", "are", "as", "at", "be", "been",
    "by", "can", "details", "do", "for", "from", "get", "has", "have", "how", "i",
    "if", "in", "is", "it", "its", "me", "more", "my", "no", "not", "of", "on", "or",
    "our", "please", "scheme", "schemes", "so", "some", "tell", "than", "that", "the",
    "their", "them", "then", "there", "these", "they", "this", "to", "under", "was", "we",
    "what", "when", "where", "which", "who", "will", "with", "would", "you", "your",
}


def normalize_token(w: str) -> str:
    """Normalize plural/singular variations to improve lexical recall."""
    w = w.lower()
    if len(w) > 3 and w.endswith("s") and not w.endswith("ss"):
        return w[:-1]
    return w


class HybridRetriever:
    """Combines dense vector cosine similarity with sparse lexical matching using RRF."""

    def __init__(self, embedder: BaseEmbeddingProvider | None = None, rrf_k: int = 60):
        self.embedder = embedder or get_default_embedder()
        self.rrf_k = rrf_k

    @staticmethod
    def _lexical_score(query_tokens: set[str], text: str, title: str = "") -> float:
        """Compute term-frequency overlap score normalized by length with scheme title boost."""
        if not query_tokens or not text:
            return 0.0
        norm_q_tokens = {normalize_token(t) for t in query_tokens}
        text_tokens = [normalize_token(t) for t in re.findall(r"\b\w+\b", text.lower())]
        if not text_tokens:
            return 0.0
        match_count = sum(1 for t in text_tokens if t in norm_q_tokens)

        title_boost = 0.0
        if title:
            title_tokens = [normalize_token(t) for t in re.findall(r"\b\w+\b", title.lower())]
            if title_tokens:
                title_matches = sum(1 for t in title_tokens if t in norm_q_tokens)
                title_overlap = title_matches / len(title_tokens)
                title_boost = (title_matches * 1.5) + (2.5 if title_overlap >= 0.35 else 0.0)

        return (match_count + title_boost) / (max(12, len(text_tokens)) ** 0.5)

    async def search(
        self,
        session: AsyncSession,
        query: str,
        category: str | None = None,
        state: str | None = None,
        source_name: str | None = None,
        top_k: int = 5,
    ) -> list[RetrievalResult]:
        """Execute hybrid search over indexed document chunks with metadata filtering."""
        if not query or not query.strip():
            return []

        # 1. Query embeddings & lexical tokens
        q_vec = np.array(self.embedder.embed_text(query), dtype=np.float32)
        all_tokens = set(re.findall(r"\b\w+\b", query.lower()))
        substantive_tokens = {t for t in all_tokens if t not in STOPWORDS}
        q_tokens = substantive_tokens if substantive_tokens else all_tokens

        # 2. Fetch candidate chunks with joined document metadata
        stmt = (
            select(RAGChunkRecord, RAGDocumentRecord)
            .join(RAGDocumentRecord, RAGChunkRecord.document_id == RAGDocumentRecord.id)
            .where(RAGDocumentRecord.is_active.is_(True))
        )

        if category:
            stmt = stmt.where(RAGDocumentRecord.category == category)
        if state and state != "All India":
            stmt = stmt.where(
                (RAGDocumentRecord.state == state) | (RAGDocumentRecord.state == "All India")
            )
        if source_name:
            stmt = stmt.where(RAGDocumentRecord.source_name == source_name)

        result = await session.execute(stmt)
        candidates = result.all()

        if not candidates:
            return []

        # 3. Score all candidates
        scored_items = []
        for chunk, doc in candidates:
            c_vec = np.array(chunk.embedding, dtype=np.float32)
            # Dot product == cosine similarity because both vectors are unit normalized
            dense_sim = float(np.dot(q_vec, c_vec))
            lex_score = self._lexical_score(
                q_tokens, f"{chunk.section_title} {chunk.chunk_text}", title=doc.title
            )

            scored_items.append({
                "chunk": chunk,
                "doc": doc,
                "dense": max(0.0, dense_sim),
                "lexical": max(0.0, lex_score),
            })

        # 4. Rank by dense similarity
        scored_items.sort(key=lambda x: x["dense"], reverse=True)
        for rank, item in enumerate(scored_items):
            item["dense_rank"] = rank + 1

        # 5. Rank by lexical score
        scored_items.sort(key=lambda x: x["lexical"], reverse=True)
        for rank, item in enumerate(scored_items):
            item["lexical_rank"] = rank + 1

        # 6. Compute Reciprocal Rank Fusion (RRF) score
        for item in scored_items:
            rrf = (1.0 / (self.rrf_k + item["dense_rank"])) + (1.0 / (self.rrf_k + item["lexical_rank"]))
            item["rrf_score"] = rrf

        # Sort by final RRF score
        scored_items.sort(key=lambda x: x["rrf_score"], reverse=True)

        # 7. Format top_k results
        top_results = []
        for item in scored_items[:top_k]:
            chunk = item["chunk"]
            doc = item["doc"]
            top_results.append(
                RetrievalResult(
                    chunk_id=chunk.id,
                    document_id=doc.id,
                    scheme_title=doc.title,
                    section_title=chunk.section_title,
                    chunk_text=chunk.chunk_text,
                    source_name=doc.source_name,
                    source_url=doc.source_url,
                    dense_score=round(item["dense"], 4),
                    lexical_score=round(item["lexical"], 4),
                    rrf_score=round(item["rrf_score"], 6),
                    metadata={**chunk.metadata_json, "category": doc.category, "state": doc.state},
                )
            )

        return top_results
