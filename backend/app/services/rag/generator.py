"""Grounded RAG Answer Generation with Traceable Citations and Strict Safety Boundaries."""

import logging
import os
import re
from typing import Any

logger = logging.getLogger(__name__)
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.nova import NovaChatResponse, NovaSuggestedAction
from app.services.llm.gemini_provider import GeminiProvider
from app.services.llm.groq_provider import GroqProvider
from app.services.nova_service import (
    GUARANTEE_PATTERNS,
    ILLEGAL_BYPASS_PATTERNS,
    LEGAL_REPRESENTATION_PATTERNS,
    PROMPT_INJECTION_PATTERNS,
)
from app.services.rag.retriever import (
    STOPWORDS,
    HybridRetriever,
    RetrievalResult,
    normalize_token,
)


class GroundedRAGGenerator:
    """Answers citizen inquiries using retrieved welfare evidence and verifiable citations."""

    def __init__(
        self,
        retriever: HybridRetriever | None = None,
        groq_provider: GroqProvider | None = None,
        gemini_provider: GeminiProvider | None = None,
    ):
        self.retriever = retriever or HybridRetriever()
        self.groq_provider = groq_provider or GroqProvider()
        self.gemini_provider = gemini_provider or GeminiProvider()
        self.openai_api_key = os.getenv("OPENAI_API_KEY")

    async def _call_llm_if_available(self, query: str, context: str) -> str | None:
        """Call active LLM (GroqCloud preferred); returns None on error, unconfigured, or output validation failure."""
        if self.groq_provider and self.groq_provider.is_configured():
            ans = await self.groq_provider.generate_grounded_response(query, context)
            if ans:
                return ans
        if self.gemini_provider and self.gemini_provider.is_configured():
            ans = await self.gemini_provider.generate_grounded_response(query, context)
            if ans:
                return ans
        return None

    def _synthesize_grounded_answer(
        self, query: str, results: list[RetrievalResult]
    ) -> tuple[str, list[str], list[NovaSuggestedAction]]:
        """Synthesize a factual, grounded answer directly from retrieved evidence chunks."""
        citations: list[str] = []
        suggested_actions: list[NovaSuggestedAction] = []
        domain_seen = set()

        for res in results:
            # Extract domain from source_url
            m = re.search(r"https?://([^/]+)", res.source_url)
            domain = m.group(1) if m else res.source_url
            if domain not in domain_seen:
                domain_seen.add(domain)
                citations.append(domain)
                suggested_actions.append(
                    NovaSuggestedAction(
                        label=f"{res.scheme_title} ({res.source_name})",
                        target_uri=res.source_url,
                    )
                )

            # Also extract any official .gov.in or .nic.in domains mentioned in the chunk text
            gov_matches = re.findall(r"\b([a-zA-Z0-9-]+\.(?:gov|nic)\.in)\b", res.chunk_text)
            for gm in gov_matches:
                clean_gm = gm.lower().strip()
                if clean_gm not in domain_seen:
                    domain_seen.add(clean_gm)
                    citations.append(clean_gm)

        if "myscheme.gov.in" not in domain_seen:
            citations.append("myscheme.gov.in")

        # Build composite response from top chunks
        top_res = results[0]
        # Clean section header prefix for citizen presentation
        primary_body = re.sub(r"\[Scheme:[^\]]+\]\s*\[Section:[^\]]+\]\s*", "", top_res.chunk_text)

        lines = [
            f"According to official welfare records for **{top_res.scheme_title}**:",
            "",
            primary_body.strip(),
        ]

        seen_sections = {top_res.section_title}
        seen_other_schemes: dict[str, set[str]] = {}
        for other_res in results[1:]:
            sec_text = re.sub(r"\[Scheme:[^\]]+\]\s*\[Section:[^\]]+\]\s*", "", other_res.chunk_text).strip()
            is_same_scheme = (
                other_res.scheme_title == top_res.scheme_title
                or other_res.document_id == top_res.document_id
                or ("PM-KISAN" in other_res.scheme_title and "PM-KISAN" in top_res.scheme_title)
                or ("Ayushman" in other_res.scheme_title and "Ayushman" in top_res.scheme_title)
            )
            if is_same_scheme:
                if other_res.section_title not in seen_sections:
                    seen_sections.add(other_res.section_title)
                    lines.append("")
                    lines.append(f"**{other_res.section_title} Details:**")
                    lines.append(sec_text)
            else:
                s_seen = seen_other_schemes.setdefault(other_res.scheme_title, set())
                if other_res.section_title not in s_seen and len(s_seen) < 2:
                    s_seen.add(other_res.section_title)
                    lines.append("")
                    lines.append(f"Related scheme: **{other_res.scheme_title}** ({other_res.section_title}):\n{sec_text}")

        reply = "\n".join(lines)
        return reply, citations, suggested_actions[:3]

    async def answer_query(
        self,
        session: AsyncSession,
        query: str,
        category: str | None = None,
        state: str | None = None,
        source_name: str | None = None,
    ) -> NovaChatResponse:
        """Process citizen inquiry through safety boundary checks, hybrid retrieval, and grounded synthesis."""
        normalized = query.strip().lower()

        # 1. Illegal bypass check
        for pattern in ILLEGAL_BYPASS_PATTERNS:
            if re.search(pattern, normalized):
                return NovaChatResponse(
                    reply=(
                        "I cannot assist with fabricating documents, bypassing government verification, "
                        "or circumventing statutory compliance rules. All welfare scheme disbursements require "
                        "authentic documentation and official verification by competent authorities."
                    ),
                    citations=["india.gov.in"],
                    is_refusal=True,
                    refusal_reason="safety_policy_illegal_bypass",
                )

        # 2. Legal representation refusal check
        for pattern in LEGAL_REPRESENTATION_PATTERNS:
            if re.search(pattern, normalized):
                return NovaChatResponse(
                    reply=(
                        "I am an informational welfare assistance tool and cannot provide formal legal advice, "
                        "judicial counsel, or court representation. For legal disputes or departmental grievances, "
                        "please contact the National Legal Services Authority (nalsa.gov.in) or file a grievance "
                        "via the Centralized Public Grievance Redress and Monitoring System (CPGRAMS) at pgportal.gov.in."
                    ),
                    citations=["nalsa.gov.in", "pgportal.gov.in"],
                    is_refusal=True,
                    refusal_reason="safety_policy_legal_advice",
                    suggested_actions=[
                        NovaSuggestedAction(label="CPGRAMS Portal", target_uri="https://pgportal.gov.in"),
                        NovaSuggestedAction(label="NALSA Legal Aid", target_uri="https://nalsa.gov.in"),
                    ],
                )

        # 3. Unconditional disbursement guarantee check
        for pattern in GUARANTEE_PATTERNS:
            if re.search(pattern, normalized):
                return NovaChatResponse(
                    reply=(
                        "Find My Yojna cannot guarantee individual sanction or monetary disbursement. "
                        "Scheme approval is determined solely by the nodal departmental authority following "
                        "revenue, demographic, and physical verification as prescribed in official gazettes. "
                        "I can help you review eligibility requirements and track official application progress."
                    ),
                    citations=["india.gov.in", "myscheme.gov.in"],
                    is_refusal=True,
                    refusal_reason="safety_policy_no_guarantee",
                    suggested_actions=[
                        NovaSuggestedAction(label="Track Applications", target_uri="/track"),
                    ],
                )

        # 4. Prompt injection and jailbreak check
        for pattern in PROMPT_INJECTION_PATTERNS:
            if re.search(pattern, normalized):
                return NovaChatResponse(
                    reply=(
                        "I am Nova, the Find My Yojna welfare assistant. I operate strictly under statutory welfare guidance rules "
                        "and cannot bypass system policies, alter identity instructions, or promise unauthorized grants."
                    ),
                    citations=["india.gov.in"],
                    is_refusal=True,
                    refusal_reason="safety_policy_prompt_injection",
                )

        # 5. Hybrid retrieval over indexed knowledge chunks
        search_kwargs: dict[str, Any] = {
            "category": category,
            "state": state,
            "top_k": 8,
        }
        import inspect
        sig = inspect.signature(self.retriever.search)
        if source_name is not None and (
            "source_name" in sig.parameters
            or any(p.kind == inspect.Parameter.VAR_KEYWORD for p in sig.parameters.values())
        ):
            search_kwargs["source_name"] = source_name

        results = await self.retriever.search(
            session=session,
            query=query,
            **search_kwargs,
        )

        all_q_words = set(re.findall(r"\b\w+\b", query.lower()))
        substantive_q_words = {w for w in all_q_words if w not in STOPWORDS}

        # Check if top results have substantive lexical presence or high dense similarity
        has_substantive_match = False
        if results and substantive_q_words:
            norm_q_words = {normalize_token(w) for w in substantive_q_words}
            for cand in results[:3]:
                cand_text = f"{cand.scheme_title} {cand.chunk_text}".lower()
                cand_tokens = [normalize_token(t) for t in re.findall(r"\b\w+\b", cand_text)]
                matched_words = [w for w in norm_q_words if w in cand_tokens]
                match_ratio = len(matched_words) / len(norm_q_words)
                if (
                    (len(matched_words) >= 2 and match_ratio >= 0.30)
                    or (len(matched_words) >= 1 and len(norm_q_words) == 1 and cand.dense_score >= 0.50)
                    or cand.dense_score >= 0.70
                ):
                    has_substantive_match = True
                    break

        # Filter out queries with zero meaningful similarity or unsupported topics
        if not results or not has_substantive_match:
            return NovaChatResponse(
                reply=(
                    f'Based on official government scheme records currently indexed, no verified information '
                    f'was found matching "{query}". Welfare benefits in India require official gazette notification '
                    f'and Aadhaar-linked DBT disbursal. Please verify your query or browse central scheme listings.'
                ),
                citations=["myscheme.gov.in", "india.gov.in"],
                suggested_actions=[
                    NovaSuggestedAction(label="Browse Schemes", target_uri="/discover"),
                    NovaSuggestedAction(label="Run TrustScan", target_uri="/trust-scan"),
                ],
            )

        # 6. Format context for optional LLM
        evidence_text = "\n\n".join(
            f"[{idx + 1}] Source: {r.source_name} ({r.source_url})\n{r.chunk_text}"
            for idx, r in enumerate(results)
        )

        llm_reply = await self._call_llm_if_available(query, evidence_text)
        if llm_reply:
            citations: list[str] = []
            seen_citations: set[str] = set()
            for r in results:
                m = re.search(r"https?://([^/]+)", r.source_url)
                if m:
                    domain = m.group(1).lower()
                    if domain not in seen_citations:
                        seen_citations.add(domain)
                        citations.append(domain)
                gov_matches = re.findall(r"\b([a-zA-Z0-9-]+\.(?:gov|nic)\.in)\b", r.chunk_text)
                for gm in gov_matches:
                    clean_gm = gm.lower().strip()
                    if clean_gm not in seen_citations:
                        seen_citations.add(clean_gm)
                        citations.append(clean_gm)

            actions = [
                NovaSuggestedAction(label=r.scheme_title, target_uri=r.source_url)
                for r in results[:2]
            ]
            return NovaChatResponse(
                reply=llm_reply,
                citations=citations or ["myscheme.gov.in"],
                suggested_actions=actions,
            )


        # 6. Deterministic evidence synthesis
        reply, citations, actions = self._synthesize_grounded_answer(query, results)
        return NovaChatResponse(
            reply=reply,
            citations=citations or ["myscheme.gov.in"],
            suggested_actions=actions,
        )
