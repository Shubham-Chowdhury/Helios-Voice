"""Grounded RAG Answer Generation with Traceable Citations and Strict Safety Boundaries."""

import logging
import os
import re

import httpx

logger = logging.getLogger(__name__)
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.nova import NovaChatResponse, NovaSuggestedAction
from app.services.nova_service import (
    GUARANTEE_PATTERNS,
    ILLEGAL_BYPASS_PATTERNS,
    LEGAL_REPRESENTATION_PATTERNS,
    PROMPT_INJECTION_PATTERNS,
)
from app.services.rag.retriever import STOPWORDS, HybridRetriever, RetrievalResult


class GroundedRAGGenerator:
    """Answers citizen inquiries using retrieved welfare evidence and verifiable citations."""

    def __init__(self, retriever: HybridRetriever | None = None):
        self.retriever = retriever or HybridRetriever()
        self.gemini_api_key = os.getenv("GEMINI_API_KEY")
        self.openai_api_key = os.getenv("OPENAI_API_KEY")

    async def _call_llm_if_available(self, query: str, context: str) -> str | None:
        """Call external LLM if configured; returns None if keys are absent or on error."""
        if self.gemini_api_key:
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={self.gemini_api_key}"
                prompt = (
                    "You are Nova, the official citizen welfare AI assistant for Find My Yojna (Helios).\n"
                    "Answer the citizen's inquiry truthfully and concisely using ONLY the provided official evidence.\n"
                    "Do NOT invent perks, criteria, or deadlines not present in the evidence.\n"
                    "Always mention relevant official .gov.in URLs.\n\n"
                    f"Evidence:\n{context}\n\n"
                    f"Citizen Query: {query}"
                )
                payload = {"contents": [{"parts": [{"text": prompt}]}]}
                async with httpx.AsyncClient(timeout=6.0) as client:
                    resp = await client.post(url, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        candidates = data.get("candidates", [])
                        if candidates:
                            return candidates[0]["content"]["parts"][0]["text"].strip()
            except Exception as e:  # noqa: BLE001
                logger.debug("External LLM call failed or skipped: %s", e)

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
        for other_res in results[1:]:
            sec_text = re.sub(r"\[Scheme:[^\]]+\]\s*\[Section:[^\]]+\]\s*", "", other_res.chunk_text)
            if other_res.scheme_title == top_res.scheme_title:
                if other_res.section_title not in seen_sections:
                    seen_sections.add(other_res.section_title)
                    lines.append("")
                    lines.append(f"**{other_res.section_title} Details:**")
                    lines.append(sec_text.strip())
            else:
                lines.append("")
                lines.append(f"Related scheme: **{other_res.scheme_title}** also offers relevant support.")

        reply = "\n".join(lines)
        return reply, citations, suggested_actions[:3]

    async def answer_query(
        self,
        session: AsyncSession,
        query: str,
        category: str | None = None,
        state: str | None = None,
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
        results = await self.retriever.search(
            session=session,
            query=query,
            category=category,
            state=state,
            top_k=5,
        )

        all_q_words = set(re.findall(r"\b\w+\b", query.lower()))
        substantive_q_words = {w for w in all_q_words if w not in STOPWORDS}

        # Check if top results have substantive lexical presence or high dense similarity
        has_substantive_match = False
        if results and substantive_q_words:
            top_text = f"{results[0].scheme_title} {results[0].chunk_text}".lower()
            matched_words = [w for w in substantive_q_words if w in top_text]
            match_ratio = len(matched_words) / len(substantive_q_words)
            if (
                (len(matched_words) >= 2 and match_ratio >= 0.30)
                or (len(matched_words) >= 1 and len(substantive_q_words) == 1 and results[0].dense_score >= 0.50)
                or results[0].dense_score >= 0.72
            ):
                has_substantive_match = True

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
            citations = list({re.search(r"https?://([^/]+)", r.source_url).group(1) for r in results if r.source_url})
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
