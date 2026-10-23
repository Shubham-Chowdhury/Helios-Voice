"""Automation Pipeline Endpoints for Text Reports and Voice Notes."""

import json
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.response import ApiResponse
from app.db.session import get_db
from app.models.automation import AutomationReportRecord
from app.services.pipeline.audio_transcriber import AudioTranscriber
from app.services.pipeline.orchestrator import PipelineExecutionResult, PipelineOrchestrator

router = APIRouter(prefix="/pipeline", tags=["Automation Pipeline"])


class TextReportRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Citizen inquiry or demographic report text")
    userId: str | None = Field(None, description="Optional registered citizen ID")
    userContext: dict[str, Any] | None = Field(default_factory=dict, description="Optional existing profile context")
    language: str | None = Field("hi", description="Language preference ('hi', 'en', 'hinglish')")
    idempotencyKey: str | None = Field(None, description="Optional client key to prevent duplicate processing")


class PipelineReportResponse(BaseModel):
    correlationId: str
    reportId: str
    channel: str
    language: str
    inputText: str
    transcription: str | None
    transcriptionConfidence: float | None
    extractedDemographics: dict[str, Any]
    inquiryType: str
    ragRetrievalPerformed: bool
    retrievedDocumentIds: list[str]
    retrievedVersions: list[int]
    matchedSchemeIds: list[str]
    topSchemeId: str | None
    eligibilityDecision: str
    decision: str
    groundedAnswer: str | None
    citations: list[str]
    spokenResponse: str
    notificationId: str | None
    notificationStatus: str | None
    isDuplicateRetry: bool
    traceStages: list[dict[str, Any]]
    totalDurationMs: float


def _to_response_dto(result: PipelineExecutionResult) -> PipelineReportResponse:
    return PipelineReportResponse(
        correlationId=result.correlation_id,
        reportId=result.report_id,
        channel=result.channel,
        language=result.language,
        inputText=result.input_text,
        transcription=result.transcription,
        transcriptionConfidence=result.transcription_confidence,
        extractedDemographics=result.extracted_demographics,
        inquiryType=result.inquiry_type,
        ragRetrievalPerformed=result.rag_retrieval_performed,
        retrievedDocumentIds=result.retrieved_document_ids,
        retrievedVersions=result.retrieved_versions,
        matchedSchemeIds=result.matched_scheme_ids,
        topSchemeId=result.top_scheme_id,
        eligibilityDecision=result.eligibility_decision,
        decision=result.decision,
        groundedAnswer=result.grounded_answer,
        citations=result.citations,
        spokenResponse=result.spoken_response,
        notificationId=result.notification_id,
        notificationStatus=result.notification_status,
        isDuplicateRetry=result.is_duplicate_retry,
        traceStages=result.trace_stages,
        totalDurationMs=result.total_duration_ms,
    )


@router.post(
    "/text-report",
    response_model=ApiResponse[PipelineReportResponse],
    summary="Process Citizen Text Report through Automated Knowledge & Matching Pipeline",
)
async def submit_text_report(
    payload: TextReportRequest,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[PipelineReportResponse]:
    """Execute end-to-end processing for a text inquiry or demographic report."""
    orchestrator = PipelineOrchestrator()
    result = await orchestrator.process(
        session=db,
        channel="text_report",
        text_content=payload.text,
        user_id=payload.userId,
        user_context=payload.userContext,
        language_preference=payload.language or "hi",
        idempotency_key=payload.idempotencyKey,
    )
    return ApiResponse.ok(_to_response_dto(result))


@router.post(
    "/voice-note",
    response_model=ApiResponse[PipelineReportResponse],
    summary="Process Citizen Audio Voice Note through Whisper Transcription and Automation Pipeline",
)
async def submit_voice_note(
    audio_file: UploadFile = File(..., description="Recorded audio file (WAV, MP3, WebM, M4A, OGG)"),
    userId: str | None = Form(None),
    userContext: str | None = Form(None),
    language: str | None = Form("hi"),
    idempotencyKey: str | None = Form(None),
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[PipelineReportResponse]:
    """Execute real Whisper transcription and full automation pipeline for an uploaded voice note."""
    audio_bytes = await audio_file.read()
    if not audio_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded audio file was empty.",
        )

    parsed_context = None
    if userContext:
        try:
            parsed_context = json.loads(userContext)
        except (json.JSONDecodeError, TypeError):
            parsed_context = {}

    orchestrator = PipelineOrchestrator()
    result = await orchestrator.process(
        session=db,
        channel="voice_note",
        audio_bytes=audio_bytes,
        audio_filename=audio_file.filename or "recording.wav",
        user_id=userId,
        user_context=parsed_context,
        language_preference=language or "hi",
        idempotency_key=idempotencyKey,
    )
    return ApiResponse.ok(_to_response_dto(result))


@router.post(
    "/transcribe",
    response_model=ApiResponse[dict[str, Any]],
    summary="Real Audio Transcription with Multi-Language Support and Confidence Scoring",
)
async def transcribe_only(
    audio_file: UploadFile = File(..., description="Recorded audio file"),
    languageHint: str | None = Form(None),
) -> ApiResponse[dict[str, Any]]:
    """Transcribe uploaded audio file directly via GroqCloud Whisper."""
    audio_bytes = await audio_file.read()
    transcriber = AudioTranscriber()
    res = await transcriber.transcribe(
        audio_bytes=audio_bytes,
        filename=audio_file.filename or "audio.wav",
        language_hint=languageHint,
    )
    return ApiResponse.ok({
        "text": res.text,
        "detectedLanguage": res.detected_language,
        "confidence": res.confidence,
        "durationMs": res.duration_ms,
        "needsClarification": res.needs_clarification,
        "clarificationPrompt": res.clarification_prompt,
    })


@router.get(
    "/trace/{correlation_id}",
    response_model=ApiResponse[dict[str, Any]],
    summary="Inspect Privacy-Safe Pipeline Execution Trace by Correlation ID",
)
async def get_pipeline_trace(
    correlation_id: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[dict[str, Any]]:
    """Retrieve structured audit trace for a specific processing run."""
    stmt = select(AutomationReportRecord).where(
        AutomationReportRecord.correlation_id == correlation_id
    )
    res = await db.execute(stmt)
    record = res.scalars().first()

    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trace with Correlation ID '{correlation_id}' not found.",
        )

    return ApiResponse.ok({
        "correlationId": record.correlation_id,
        "reportId": record.id,
        "channel": record.channel,
        "language": record.language,
        "decision": record.decision,
        "ragRetrievalPerformed": record.rag_retrieval_performed,
        "retrievedDocumentIds": record.retrieved_document_ids,
        "retrievedVersions": record.retrieved_versions,
        "matchedSchemeIds": record.matched_scheme_ids,
        "topSchemeId": record.top_scheme_id,
        "notificationStatus": record.notification_status,
        "traceStages": record.trace_stages,
        "totalDurationMs": record.processing_duration_ms,
        "createdAt": record.created_at.isoformat(),
    })


@router.get(
    "/reports/{report_id}",
    response_model=ApiResponse[dict[str, Any]],
    summary="Retrieve Persisted Automation Report by ID",
)
async def get_pipeline_report(
    report_id: str,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[dict[str, Any]]:
    """Retrieve full persisted report with audit history."""
    record = await db.get(AutomationReportRecord, report_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report with ID '{report_id}' not found.",
        )

    return ApiResponse.ok({
        "reportId": record.id,
        "correlationId": record.correlation_id,
        "channel": record.channel,
        "language": record.language,
        "rawInputText": record.raw_input_text,
        "audioFilename": record.audio_filename,
        "transcription": record.transcription,
        "transcriptionConfidence": record.transcription_confidence,
        "extractedDemographics": record.extracted_demographics,
        "inquiryType": record.inquiry_type,
        "ragRetrievalPerformed": record.rag_retrieval_performed,
        "retrievedDocumentIds": record.retrieved_document_ids,
        "retrievedVersions": record.retrieved_versions,
        "matchedSchemeIds": record.matched_scheme_ids,
        "topSchemeId": record.top_scheme_id,
        "decision": record.decision,
        "spokenResponse": record.spoken_response,
        "groundedAnswer": record.grounded_answer,
        "citations": record.citations,
        "notificationId": record.notification_id,
        "notificationStatus": record.notification_status,
        "createdAt": record.created_at.isoformat(),
    })
