"""Unified Automation Pipeline Orchestrator for Text Reports and Voice Notes."""

import logging
import time
import uuid
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.automation import AutomationReportRecord
from app.models.scheme import SchemeRecord
from app.models.signals import SignalNotificationRecord
from app.models.user import UserProfileRecord
from app.schemas.profile import UserDemographics
from app.services.eligibility_engine import evaluate_scheme
from app.services.pipeline.audio_transcriber import AudioTranscriber, TranscriptionResult
from app.services.pipeline.extractor import ExtractedReportData, extract_from_text
from app.services.rag.generator import GroundedRAGGenerator
from app.services.rag.processor import compute_sha256

logger = logging.getLogger(__name__)


@dataclass
class StageTrace:
    stage: str
    status: str
    duration_ms: float
    details: dict[str, Any] = field(default_factory=dict)


@dataclass
class PipelineExecutionResult:
    correlation_id: str
    report_id: str
    channel: str
    language: str
    input_text: str
    transcription: str | None
    transcription_confidence: float | None
    extracted_demographics: dict[str, Any]
    inquiry_type: str
    rag_retrieval_performed: bool
    retrieved_document_ids: list[str]
    retrieved_versions: list[int]
    matched_scheme_ids: list[str]
    top_scheme_id: str | None
    eligibility_decision: str
    decision: str  # 'accepted' | 'needs_review' | 'clarification_needed' | 'inconclusive'
    grounded_answer: str | None
    citations: list[str]
    spoken_response: str
    notification_id: str | None
    notification_status: str | None
    is_duplicate_retry: bool
    trace_stages: list[dict[str, Any]]
    total_duration_ms: float


class PipelineOrchestrator:
    """Orchestrates end-to-end automation from text or audio input to persistence and notification."""

    def __init__(
        self,
        transcriber: AudioTranscriber | None = None,
        rag_generator: GroundedRAGGenerator | None = None,
    ):
        self.transcriber = transcriber or AudioTranscriber()
        self.rag_generator = rag_generator or GroundedRAGGenerator()

    async def process(
        self,
        session: AsyncSession,
        channel: str,  # 'text_report' | 'voice_note'
        text_content: str | None = None,
        audio_bytes: bytes | None = None,
        audio_filename: str = "recording.wav",
        user_id: str | None = None,
        user_context: dict[str, Any] | None = None,
        language_preference: str | None = None,
        idempotency_key: str | None = None,
    ) -> PipelineExecutionResult:
        """Execute full end-to-end automation pipeline with correlation tracing."""
        start_total = time.perf_counter()
        correlation_id = f"cor-pipe-{uuid.uuid4().hex[:10]}"
        stages: list[StageTrace] = []

        # -------------------------------------------------------------
        # Stage 1: Input Validation & Idempotency / Deduplication Check
        # -------------------------------------------------------------
        s1_start = time.perf_counter()
        if channel == "voice_note":
            raw_hash_source = f"voice:{user_id or 'anon'}:{compute_sha256(audio_bytes or b'')}"
        else:
            raw_hash_source = f"text:{user_id or 'anon'}:{(text_content or '').strip().lower()}"

        idempotency_hash = compute_sha256(idempotency_key or raw_hash_source)

        # Check existing report with identical hash (idempotent duplicate prevention)
        existing_report = None
        if idempotency_key:
            stmt = select(AutomationReportRecord).where(
                AutomationReportRecord.idempotency_hash == idempotency_hash
            ).order_by(AutomationReportRecord.created_at.desc()).limit(1)
            res = await session.execute(stmt)
            existing_report = res.scalars().first()

        s1_duration = round((time.perf_counter() - s1_start) * 1000, 2)

        if existing_report:
            stages.append(
                StageTrace(
                    stage="input_validation",
                    status="cached_duplicate",
                    duration_ms=s1_duration,
                    details={"correlation_id": existing_report.correlation_id, "idempotency_hash": idempotency_hash},
                )
            )
            total_dur = round((time.perf_counter() - start_total) * 1000, 2)
            return PipelineExecutionResult(
                correlation_id=existing_report.correlation_id,
                report_id=existing_report.id,
                channel=existing_report.channel,
                language=existing_report.language,
                input_text=existing_report.raw_input_text or "",
                transcription=existing_report.transcription,
                transcription_confidence=existing_report.transcription_confidence,
                extracted_demographics=existing_report.extracted_demographics or {},
                inquiry_type=existing_report.inquiry_type,
                rag_retrieval_performed=existing_report.rag_retrieval_performed,
                retrieved_document_ids=existing_report.retrieved_document_ids or [],
                retrieved_versions=existing_report.retrieved_versions or [],
                matched_scheme_ids=existing_report.matched_scheme_ids or [],
                top_scheme_id=existing_report.top_scheme_id,
                eligibility_decision=existing_report.eligibility_decision,
                decision=existing_report.decision,
                grounded_answer=existing_report.grounded_answer,
                citations=existing_report.citations or [],
                spoken_response=existing_report.spoken_response,
                notification_id=existing_report.notification_id,
                notification_status="skipped_duplicate",
                is_duplicate_retry=True,
                trace_stages=[asdict(s) for s in stages] + (existing_report.trace_stages or []),
                total_duration_ms=total_dur,
            )

        stages.append(
            StageTrace(
                stage="input_validation",
                status="accepted",
                duration_ms=s1_duration,
                details={
                    "correlation_id": correlation_id,
                    "channel": channel,
                    "idempotency_hash": idempotency_hash,
                },
            )
        )

        # -------------------------------------------------------------
        # Stage 2: Audio Transcription (Voice Note channel)
        # -------------------------------------------------------------
        s2_start = time.perf_counter()
        raw_text = text_content or ""
        transcription_res: TranscriptionResult | None = None
        active_language = language_preference or "hi"

        if channel == "voice_note":
            transcription_res = await self.transcriber.transcribe(
                audio_bytes=audio_bytes or b"",
                filename=audio_filename,
                language_hint=language_preference,
            )
            raw_text = transcription_res.text
            active_language = transcription_res.detected_language
            s2_duration = round((time.perf_counter() - s2_start) * 1000, 2)

            stages.append(
                StageTrace(
                    stage="transcription",
                    status="completed" if not transcription_res.needs_clarification else "needs_clarification",
                    duration_ms=s2_duration,
                    details={
                        "detected_language": transcription_res.detected_language,
                        "confidence": transcription_res.confidence,
                        "words_count": len(raw_text.split()),
                    },
                )
            )

            # Check if clarification is needed due to empty, noise, or unintelligible speech
            if transcription_res.needs_clarification or not raw_text.strip():
                clarify_msg = transcription_res.clarification_prompt or (
                    "आपकी आवाज़ स्पष्ट नहीं सुनाई दी। कृपया दोबारा बोलें।"
                    if active_language == "hi"
                    else "Voice was not clear. Please speak again."
                )
                report_id = f"rep-{uuid.uuid4().hex[:8]}"
                record = AutomationReportRecord(
                    id=report_id,
                    correlation_id=correlation_id,
                    channel=channel,
                    user_id=user_id,
                    language=active_language,
                    raw_input_text="",
                    audio_filename=audio_filename,
                    audio_format=audio_filename.split(".")[-1],
                    transcription=raw_text,
                    transcription_confidence=transcription_res.confidence,
                    extracted_demographics={},
                    inquiry_type="clarification_needed",
                    extracted_keywords=[],
                    rag_retrieval_performed=False,
                    rag_skip_reason="unintelligible_audio",
                    retrieved_document_ids=[],
                    retrieved_versions=[],
                    matched_scheme_ids=[],
                    top_scheme_id=None,
                    eligibility_decision="inconclusive",
                    decision="clarification_needed",
                    spoken_response=clarify_msg,
                    grounded_answer=None,
                    citations=[],
                    notification_id=None,
                    notification_status="skipped_no_meaningful_content",
                    idempotency_hash=idempotency_hash,
                    trace_stages=[asdict(s) for s in stages],
                    processing_duration_ms=round((time.perf_counter() - start_total) * 1000, 2),
                )
                session.add(record)
                await session.commit()

                return PipelineExecutionResult(
                    correlation_id=correlation_id,
                    report_id=report_id,
                    channel=channel,
                    language=active_language,
                    input_text="",
                    transcription=raw_text,
                    transcription_confidence=transcription_res.confidence,
                    extracted_demographics={},
                    inquiry_type="clarification_needed",
                    rag_retrieval_performed=False,
                    retrieved_document_ids=[],
                    retrieved_versions=[],
                    matched_scheme_ids=[],
                    top_scheme_id=None,
                    eligibility_decision="inconclusive",
                    decision="clarification_needed",
                    grounded_answer=None,
                    citations=[],
                    spoken_response=clarify_msg,
                    notification_id=None,
                    notification_status="skipped_no_meaningful_content",
                    is_duplicate_retry=False,
                    trace_stages=[asdict(s) for s in stages],
                    total_duration_ms=round((time.perf_counter() - start_total) * 1000, 2),
                )
        else:
            stages.append(
                StageTrace(
                    stage="transcription",
                    status="skipped_text_channel",
                    duration_ms=0.0,
                    details={"channel": "text_report"},
                )
            )

        # -------------------------------------------------------------
        # Stage 3: Demographic & Intent Extraction
        # -------------------------------------------------------------
        s3_start = time.perf_counter()
        extracted: ExtractedReportData = extract_from_text(raw_text)

        # Merge known demographic context if supplied
        effective_demographics = {**extracted.demographics}
        if user_context:
            for k, v in user_context.items():
                if k not in effective_demographics and v:
                    effective_demographics[k] = v

        s3_duration = round((time.perf_counter() - s3_start) * 1000, 2)
        stages.append(
            StageTrace(
                stage="extraction",
                status="completed",
                duration_ms=s3_duration,
                details={
                    "inquiry_type": extracted.inquiry_type,
                    "extracted_fields": list(effective_demographics.keys()),
                    "requires_rag": extracted.requires_rag,
                    "requires_matching": extracted.requires_matching or bool(effective_demographics),
                },
            )
        )

        # -------------------------------------------------------------
        # Stage 4: Knowledge Retrieval (RAG) — Sole Source: Our Website
        # -------------------------------------------------------------
        s4_start = time.perf_counter()
        rag_performed = False
        rag_skip_reason = None
        retrieved_doc_ids: list[str] = []
        retrieved_versions: list[int] = []
        grounded_answer: str | None = None
        citations: list[str] = []

        if extracted.requires_rag or not effective_demographics:
            # Query Grounded RAG Generator with sole source of truth: our_knowledge_store
            rag_resp = await self.rag_generator.answer_query(
                session=session,
                query=raw_text,
                category=None,
                state=effective_demographics.get("state"),
                source_name="our_knowledge_store",
            )
            rag_performed = True
            grounded_answer = rag_resp.reply
            citations = rag_resp.citations or ["our_knowledge_store"]

            # Inspect retrieved chunks to track document provenance & versions
            search_chunks = await self.rag_generator.retriever.search(
                session=session,
                query=raw_text,
                category=None,
                state=effective_demographics.get("state"),
                source_name="our_knowledge_store",
                top_k=5,
            )
            for sc in search_chunks:
                if sc.document_id not in retrieved_doc_ids:
                    retrieved_doc_ids.append(sc.document_id)
            # Fetch versions of retrieved documents
            if retrieved_doc_ids:
                from app.models.rag import RAGDocumentRecord
                d_stmt = select(RAGDocumentRecord).where(RAGDocumentRecord.id.in_(retrieved_doc_ids))
                d_res = await session.execute(d_stmt)
                for d in d_res.scalars().all():
                    retrieved_versions.append(d.version)

            s4_duration = round((time.perf_counter() - s4_start) * 1000, 2)
            stages.append(
                StageTrace(
                    stage="knowledge_retrieval",
                    status="retrieved" if retrieved_doc_ids else "no_verified_knowledge_found",
                    duration_ms=s4_duration,
                    details={
                        "retrieved_document_ids": retrieved_doc_ids,
                        "retrieved_versions": retrieved_versions,
                        "citations": citations,
                    },
                )
            )
        else:
            rag_skip_reason = "demographic_profile_only"
            stages.append(
                StageTrace(
                    stage="knowledge_retrieval",
                    status="intentionally_skipped",
                    duration_ms=0.0,
                    details={"reason": rag_skip_reason},
                )
            )

        # -------------------------------------------------------------
        # Stage 5: Deterministic Scheme Matching
        # -------------------------------------------------------------
        s5_start = time.perf_counter()
        matched_scheme_ids: list[str] = []
        top_scheme_record: SchemeRecord | None = None
        eligibility_state = "inconclusive"

        if effective_demographics:
            # Query only published schemes
            scheme_stmt = select(SchemeRecord).where(SchemeRecord.publication_status == "published")
            scheme_res = await session.execute(scheme_stmt)
            published_schemes = scheme_res.scalars().all()

            # Build UserDemographics schema
            demo_obj = UserDemographics(
                state=effective_demographics.get("state") or "All India",
                occupation=effective_demographics.get("occupation") or "other",
                age=effective_demographics.get("age"),
                annualIncomeBracket=(
                    effective_demographics.get("annualIncomeBracket")
                    or effective_demographics.get("income_bracket")
                    or effective_demographics.get("incomeBracket")
                    or "below_1_lakh"
                ),
                socialCategory=(
                    effective_demographics.get("socialCategory")
                    or effective_demographics.get("casteCategory")
                    or effective_demographics.get("category")
                ),
            )

            scored_schemes = []
            for s in published_schemes:
                match_result = evaluate_scheme(s, demo_obj, user_id=user_id)
                if match_result.state == "eligible":
                    scored_schemes.append((s, match_result.confidenceScore, match_result))
                elif match_result.state in ("potentially_eligible", "insufficient_information"):
                    scored_schemes.append((s, match_result.confidenceScore * 0.7, match_result))

            scored_schemes.sort(key=lambda x: x[1], reverse=True)

            if scored_schemes:
                top_scheme_record, _top_score, top_eval = scored_schemes[0]
                matched_scheme_ids = [sc[0].id for sc in scored_schemes[:5]]
                if top_eval.state == "eligible":
                    eligibility_state = "accepted"
                else:
                    eligibility_state = "needs_review"

        s5_duration = round((time.perf_counter() - s5_start) * 1000, 2)
        stages.append(
            StageTrace(
                stage="matching_and_eligibility",
                status=eligibility_state,
                duration_ms=s5_duration,
                details={
                    "matched_scheme_ids": matched_scheme_ids,
                    "top_scheme": top_scheme_record.title if top_scheme_record else None,
                    "decision": eligibility_state,
                },
            )
        )

        # -------------------------------------------------------------
        # Stage 6: Decision Formulation & Spoken Response Generation
        # -------------------------------------------------------------
        if eligibility_state == "accepted" and top_scheme_record:
            decision = "accepted"
            if active_language == "en":
                spoken_response = (
                    f"Based on your confirmed details, you may be eligible for {top_scheme_record.title}. "
                    f"{top_scheme_record.tagline or top_scheme_record.summary[:150]}. "
                    f"Final approval requires official revenue verification."
                )
            else:
                spoken_response = (
                    f"आपकी जानकारी के आधार पर, आप {top_scheme_record.title} के लिए संभावित रूप से पात्र हैं। "
                    f"{top_scheme_record.summary[:150]}। "
                    f"अंतिम स्वीकृति आधिकारिक सत्यापन पर निर्भर करती है।"
                )
        elif eligibility_state == "needs_review" and top_scheme_record:
            decision = "needs_review"
            if active_language == "en":
                spoken_response = (
                    f"You have potential matching benefits under {top_scheme_record.title}, but additional statutory "
                    f"documents or revenue verification are required before eligibility can be confirmed."
                )
            else:
                spoken_response = (
                    f"आप {top_scheme_record.title} के लिए आवेदन कर सकते हैं, किंतु अंतिम पात्रता की पुष्टि हेतु "
                    f"कुछ अतिरिक्त दस्तावेज़ों के सत्यापन की आवश्यकता होगी।"
                )
        elif grounded_answer:
            decision = "accepted" if retrieved_doc_ids else "inconclusive"
            spoken_response = grounded_answer
        else:
            decision = "inconclusive"
            if active_language == "en":
                spoken_response = (
                    "No verified government scheme records were found matching your inquiry in our published store. "
                    "Please verify your details or browse central welfare listings."
                )
            else:
                spoken_response = (
                    "हमारे प्रकाशित सरकारी ज्ञानकोष में आपकी जानकारी से मेल खाती कोई योजना नहीं मिली। "
                    "कृपया अपने विवरण जांचें या केंद्रीय योजना सूची देखें।"
                )

        # -------------------------------------------------------------
        # Stage 7: Notification Creation (Consented Citizens)
        # -------------------------------------------------------------
        s7_start = time.perf_counter()
        notification_id: str | None = None
        notification_status: str | None = "skipped_no_user"

        if user_id:
            user_profile = await session.get(UserProfileRecord, user_id)
            if user_profile:
                prefs = user_profile.notification_preferences or {}
                if prefs.get("allowSchemeUpdates", True) and top_scheme_record:
                    # Idempotent notification check
                    notif_hash = compute_sha256(f"{user_id}:{top_scheme_record.id}:{decision}")[:12]
                    nid = f"notif-auto-{top_scheme_record.id}-{notif_hash}"
                    existing_notif = await session.get(SignalNotificationRecord, nid)
                    if not existing_notif:
                        notif_rec = SignalNotificationRecord(
                            id=nid,
                            user_id=user_id,
                            category=top_scheme_record.category,
                            priority="high" if decision == "accepted" else "medium",
                            title=f"योजना: {top_scheme_record.title}",
                            message=(
                                f"आपकी रिपोर्ट के आधार पर: {spoken_response[:200]}"
                            ),
                            related_scheme_id=top_scheme_record.id,
                            action_label="विवरण देखें",
                            action_target_uri=f"/schemes/{top_scheme_record.slug}",
                            is_read=False,
                            delivery_status="delivered",
                            delivered_at=datetime.now(UTC),
                        )
                        session.add(notif_rec)
                        notification_id = nid
                        notification_status = "created"
                    else:
                        notification_id = existing_notif.id
                        notification_status = "skipped_duplicate"
                else:
                    notification_status = "skipped_no_consent"

        s7_duration = round((time.perf_counter() - s7_start) * 1000, 2)
        stages.append(
            StageTrace(
                stage="notification",
                status=notification_status or "skipped",
                duration_ms=s7_duration,
                details={"notification_id": notification_id, "status": notification_status},
            )
        )

        # -------------------------------------------------------------
        # Stage 8: Database Persistence & Audit Record
        # -------------------------------------------------------------
        s8_start = time.perf_counter()
        report_id = f"rep-{uuid.uuid4().hex[:8]}"
        total_duration = round((time.perf_counter() - start_total) * 1000, 2)

        stages.append(
            StageTrace(
                stage="persistence",
                status="completed",
                duration_ms=round((time.perf_counter() - s8_start) * 1000, 2),
                details={"report_id": report_id, "correlation_id": correlation_id},
            )
        )

        trace_dict_list = [asdict(s) for s in stages]

        report_record = AutomationReportRecord(
            id=report_id,
            correlation_id=correlation_id,
            channel=channel,
            user_id=user_id,
            language=active_language,
            raw_input_text=raw_text,
            audio_filename=audio_filename if channel == "voice_note" else None,
            audio_format=audio_filename.split(".")[-1] if channel == "voice_note" else None,
            transcription=raw_text if channel == "voice_note" else None,
            transcription_confidence=transcription_res.confidence if transcription_res else None,
            extracted_demographics=effective_demographics,
            inquiry_type=extracted.inquiry_type,
            extracted_keywords=extracted.scheme_keywords,
            rag_retrieval_performed=rag_performed,
            rag_skip_reason=rag_skip_reason,
            retrieved_document_ids=retrieved_doc_ids,
            retrieved_versions=retrieved_versions,
            matched_scheme_ids=matched_scheme_ids,
            top_scheme_id=top_scheme_record.id if top_scheme_record else None,
            eligibility_decision=eligibility_state,
            decision=decision,
            spoken_response=spoken_response,
            grounded_answer=grounded_answer,
            citations=citations,
            notification_id=notification_id,
            notification_status=notification_status,
            idempotency_hash=idempotency_hash,
            trace_stages=trace_dict_list,
            processing_duration_ms=total_duration,
        )
        session.add(report_record)
        await session.commit()

        return PipelineExecutionResult(
            correlation_id=correlation_id,
            report_id=report_id,
            channel=channel,
            language=active_language,
            input_text=raw_text,
            transcription=raw_text if channel == "voice_note" else None,
            transcription_confidence=transcription_res.confidence if transcription_res else None,
            extracted_demographics=effective_demographics,
            inquiry_type=extracted.inquiry_type,
            rag_retrieval_performed=rag_performed,
            retrieved_document_ids=retrieved_doc_ids,
            retrieved_versions=retrieved_versions,
            matched_scheme_ids=matched_scheme_ids,
            top_scheme_id=top_scheme_record.id if top_scheme_record else None,
            eligibility_decision=eligibility_state,
            decision=decision,
            grounded_answer=grounded_answer,
            citations=citations,
            spoken_response=spoken_response,
            notification_id=notification_id,
            notification_status=notification_status,
            is_duplicate_retry=False,
            trace_stages=trace_dict_list,
            total_duration_ms=total_duration,
        )
