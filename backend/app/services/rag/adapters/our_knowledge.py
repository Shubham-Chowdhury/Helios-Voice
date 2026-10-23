"""Our Knowledge Store Adapter — Reads authoritative published schemes from local database."""

import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import AsyncSessionLocal
from app.models.scheme import SchemeRecord
from app.services.rag.adapters.base import BaseIngestionAdapter, IngestedDocument

logger = logging.getLogger(__name__)


class OurKnowledgeAdapter(BaseIngestionAdapter):
    """Authoritative adapter reading ONLY published schemes from our own website database.
    
    Zero external network calls, zero web scraping, zero government website dependency.
    """

    def __init__(self, session: AsyncSession | None = None):
        self._session = session

    @property
    def source_name(self) -> str:
        return "our_knowledge_store"

    @property
    def base_url(self) -> str:
        return "http://localhost:5173/admin/knowledge"

    async def fetch_documents(self) -> list[IngestedDocument]:
        """Query active, published schemes from the local database."""
        docs: list[IngestedDocument] = []

        async def _query(session: AsyncSession):
            stmt = select(SchemeRecord).where(
                SchemeRecord.publication_status == "published",
                SchemeRecord.is_synthetic_record.is_(False),
            )
            res = await session.execute(stmt)
            schemes = res.scalars().all()

            for s in schemes:
                # Build structured markdown
                benefit_text = "\n".join([f"- {b.get('title', '')}: {b.get('summary', '')}" for b in (s.benefits or [])])
                eligibility_text = "\n".join(
                    [f"- {r.get('label', '')}: {r.get('description', '')}" for r in (s.eligibility_rules or [])]
                )
                docs_text = "\n".join(
                    [f"- {d.get('label', '')}: {d.get('description', '')}" for d in (s.required_documents or [])]
                )
                official_source_data = s.official_source or {}
                steps_data = official_source_data.get("applicationSteps") or []
                steps_text = "\n".join([f"{idx + 1}. {st.get('title', '')}: {st.get('description', '')}" for idx, st in enumerate(steps_data)])
                ref_url = official_source_data.get("officialPortalUrl", "https://india.gov.in")

                markdown = (
                    f"# {s.title}\n\n"
                    f"## Overview\n{s.summary}\n\n"
                    f"{s.detailed_description}\n\n"
                    f"## Benefits\n{benefit_text or 'Direct assistance under published knowledge rules.'}\n\n"
                    f"## Eligibility\n{eligibility_text or 'Standard criteria apply.'}\n\n"
                    f"## Required Documents\n{docs_text or 'Standard identification documents.'}\n\n"
                    f"## Application Instructions\n{steps_text or 'Apply via administrative portal.'}\n\n"
                    f"## Official Reference\nPortal: {ref_url}\nAuthority: {official_source_data.get('departmentAuthority', 'Central Authority')}\n"
                )

                docs.append(
                    IngestedDocument(
                        source_name=self.source_name,
                        source_url=ref_url,
                        external_id=s.id,
                        title=s.title,
                        raw_content=markdown,
                        category=s.category,
                        state=s.state or "All India",
                        ministry=official_source_data.get("ministryName", "Central Authority"),
                        metadata={
                            "scheme_id": s.id,
                            "publication_status": "published",
                            "provenance": official_source_data.get("sourceProvenance", "administrator_maintained"),
                        },
                    )
                )

        if self._session:
            await _query(self._session)
        else:
            async with AsyncSessionLocal() as session:
                await _query(session)

        return docs
