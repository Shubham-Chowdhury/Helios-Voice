"""RAG Ingestion and Change-Detection Pipeline Orchestrator."""

import logging
import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.rag import RAGChunkRecord, RAGDocumentRecord
from app.services.rag.adapters.base import BaseIngestionAdapter, IngestedDocument
from app.services.rag.adapters.data_gov import DataGovAdapter
from app.services.rag.adapters.india_gov import IndiaGovAdapter
from app.services.rag.adapters.myscheme import MySchemeAdapter
from app.services.rag.adapters.nsp import NspAdapter
from app.services.rag.embeddings import BaseEmbeddingProvider, get_default_embedder
from app.services.rag.processor import compute_sha256, semantic_chunk_document

logger = logging.getLogger(__name__)


@dataclass
class IngestionSummary:
    total_sources: int = 0
    total_documents_processed: int = 0
    created_documents: int = 0
    updated_documents: int = 0
    unchanged_documents: int = 0
    total_chunks_indexed: int = 0
    source_breakdown: dict[str, int] = field(default_factory=dict)
    errors: list[str] = field(default_factory=list)


class IngestionPipeline:
    """Manages multi-source welfare data ingestion, hash-based change detection, and vector indexing."""

    def __init__(
        self,
        adapters: list[BaseIngestionAdapter] | None = None,
        embedder: BaseEmbeddingProvider | None = None,
    ):
        self.adapters = adapters or [
            MySchemeAdapter(),
            IndiaGovAdapter(),
            NspAdapter(),
            DataGovAdapter(),
        ]
        self.embedder = embedder or get_default_embedder()

    async def ingest_document(
        self,
        session: AsyncSession,
        doc: IngestedDocument,
    ) -> tuple[RAGDocumentRecord, bool, bool, int]:
        """Ingest a single welfare document.
        
        Returns: (record, is_created, is_updated, chunks_count)
        """
        content_hash = compute_sha256(doc.raw_content)
        now = datetime.now(UTC)

        # Look up existing document by composite key (source_name, external_id)
        stmt = select(RAGDocumentRecord).where(
            RAGDocumentRecord.source_name == doc.source_name,
            RAGDocumentRecord.external_id == doc.external_id,
        )
        result = await session.execute(stmt)
        existing_doc = result.scalars().first()

        if existing_doc:
            if existing_doc.content_hash == content_hash:
                # Content unchanged -> skip re-indexing, update touch timestamp
                existing_doc.last_ingested_at = now
                await session.flush()
                # Count existing chunks
                chunk_count_stmt = select(RAGChunkRecord).where(RAGChunkRecord.document_id == existing_doc.id)
                chunk_res = await session.execute(chunk_count_stmt)
                existing_chunks = chunk_res.scalars().all()
                return existing_doc, False, False, len(existing_chunks)

            # Content modified -> increment version and purge stale chunks
            existing_doc.raw_content = doc.raw_content
            existing_doc.content_hash = content_hash
            existing_doc.version += 1
            existing_doc.title = doc.title
            existing_doc.category = doc.category
            existing_doc.state = doc.state
            existing_doc.metadata_json = doc.metadata
            existing_doc.last_ingested_at = now

            await session.execute(
                delete(RAGChunkRecord).where(RAGChunkRecord.document_id == existing_doc.id)
            )
            doc_record = existing_doc
            is_created = False
            is_updated = True
        else:
            # New document
            doc_id = f"ragdoc-{uuid.uuid4().hex[:12]}"
            doc_record = RAGDocumentRecord(
                id=doc_id,
                source_name=doc.source_name,
                source_url=doc.source_url,
                external_id=doc.external_id,
                title=doc.title,
                raw_content=doc.raw_content,
                content_hash=content_hash,
                version=1,
                category=doc.category,
                state=doc.state,
                metadata_json=doc.metadata,
                is_active=True,
                last_ingested_at=now,
            )
            session.add(doc_record)
            await session.flush()
            is_created = True
            is_updated = False

        # Generate semantic chunks and embeddings
        processed_chunks = semantic_chunk_document(
            title=doc.title,
            raw_content=doc.raw_content,
            base_metadata={"source_name": doc.source_name, "source_url": doc.source_url},
        )

        texts_to_embed = [pc.chunk_text for pc in processed_chunks]
        embeddings = self.embedder.embed_batch(texts_to_embed)

        for pc, emb in zip(processed_chunks, embeddings, strict=False):
            chunk_record = RAGChunkRecord(
                id=f"ragchunk-{uuid.uuid4().hex[:12]}",
                document_id=doc_record.id,
                chunk_index=pc.chunk_index,
                section_title=pc.section_title,
                chunk_text=pc.chunk_text,
                chunk_hash=pc.chunk_hash,
                embedding=emb,
                token_count=pc.token_count,
                metadata_json=pc.metadata,
            )
            session.add(chunk_record)

        await session.flush()
        return doc_record, is_created, is_updated, len(processed_chunks)

    async def run_pipeline(
        self, session: AsyncSession, auto_commit: bool = True
    ) -> IngestionSummary:
        """Run complete multi-source ingestion across all registered adapters."""
        summary = IngestionSummary(total_sources=len(self.adapters))

        for adapter in self.adapters:
            try:
                docs = await adapter.fetch_documents()
                source_count = 0
                for doc in docs:
                    _, is_created, is_updated, chunks_count = await self.ingest_document(session, doc)
                    summary.total_documents_processed += 1
                    source_count += 1
                    summary.total_chunks_indexed += chunks_count

                    if is_created:
                        summary.created_documents += 1
                    elif is_updated:
                        summary.updated_documents += 1
                    else:
                        summary.unchanged_documents += 1

                summary.source_breakdown[adapter.source_name] = source_count
                if auto_commit:
                    await session.commit()
                else:
                    await session.flush()
            except Exception as e:  # noqa: BLE001
                logger.error("Error running adapter %s: %s", adapter.source_name, e)
                summary.errors.append(f"{adapter.source_name}: {e!s}")
                if auto_commit:
                    await session.rollback()

        return summary
