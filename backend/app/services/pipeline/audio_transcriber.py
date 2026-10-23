"""Audio Transcription Service powered by GroqCloud Whisper with Multi-Language Support."""

import asyncio
import io
import logging
import os
import re
import time
from dataclasses import dataclass
from typing import Any

import httpx

from app.core.config import settings
from app.services.llm.groq_provider import calculate_retry_delay, mask_api_key

logger = logging.getLogger(__name__)

SUPPORTED_AUDIO_EXTENSIONS = {
    ".wav": "audio/wav",
    ".webm": "audio/webm",
    ".mp3": "audio/mpeg",
    ".m4a": "audio/m4a",
    ".ogg": "audio/ogg",
    ".flac": "audio/flac",
}


@dataclass
class TranscriptionResult:
    text: str
    detected_language: str  # 'hi' | 'en' | 'hinglish'
    confidence: float
    duration_ms: float
    needs_clarification: bool
    clarification_prompt: str | None = None
    raw_response: dict[str, Any] | None = None


def detect_language_from_text(text: str, default_lang: str = "hi") -> str:
    """Classify transcribed text as Hindi, English, or Hinglish."""
    if not text or not text.strip():
        return default_lang

    # Devanagari Unicode range: \u0900-\u097F
    devanagari_count = len(re.findall(r"[\u0900-\u097F]", text))
    total_letters = len(re.findall(r"[a-zA-Z\u0900-\u097F]", text))

    if total_letters == 0:
        return default_lang

    ratio = devanagari_count / total_letters

    if ratio >= 0.25:
        return "hi"

    # Check for common Hinglish transliterated keywords
    lower = text.lower()
    hinglish_markers = {
        "yojana", "yojna", "kisan", "aavedan", "patrata", "dastavez", "namaste",
        "shuru", "theek", "paisa", "sahayata", "labh", "sarkar", "sarkari",
        "kaise", "kya", "hain", "mera", "meri", "hum", "chahiye", "milega",
    }
    tokens = set(re.findall(r"\b\w+\b", lower))
    common_markers = tokens.intersection(hinglish_markers)

    if len(common_markers) >= 1:
        return "hinglish"

    return "en"


class AudioTranscriber:
    """Transcribes citizen voice notes via GroqCloud Whisper API."""

    def __init__(
        self,
        api_key: str | None = None,
        model: str = "whisper-large-v3",
        timeout_seconds: float = 25.0,
        max_retries: int = 2,
    ):
        self.api_key = api_key or settings.GROQ_API_KEY
        self.model = model
        self.timeout_seconds = timeout_seconds
        self.max_retries = max_retries
        self.endpoint = "https://api.groq.com/openai/v1/audio/transcriptions"

    def is_configured(self) -> bool:
        if not self.api_key:
            return False
        clean = self.api_key.strip()
        return bool(clean and not clean.startswith(("your_", "your-")) and len(clean) >= 15)

    async def transcribe(
        self,
        audio_bytes: bytes,
        filename: str = "recording.wav",
        language_hint: str | None = None,
        client: httpx.AsyncClient | None = None,
    ) -> TranscriptionResult:
        """Transcribe audio bytes to text with confidence estimation and language detection."""
        start_time = time.perf_counter()

        # 1. Validation of audio bytes
        if not audio_bytes or len(audio_bytes) < 100:
            duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
            return TranscriptionResult(
                text="",
                detected_language=language_hint or "hi",
                confidence=0.0,
                duration_ms=duration_ms,
                needs_clarification=True,
                clarification_prompt=(
                    "ऑडियो बहुत छोटा या खाली था। कृपया अपना प्रश्न स्पष्ट आवाज़ में दोबारा बोलें।"
                    if (language_hint or "hi") == "hi"
                    else "Audio recording was empty or too brief. Please speak clearly again."
                ),
            )

        # Determine MIME type from filename extension
        _, ext = os.path.splitext(filename.lower())
        mime_type = SUPPORTED_AUDIO_EXTENSIONS.get(ext, "audio/wav")

        if not self.is_configured():
            # If GroqCloud is unconfigured, return safe degraded response requesting text input
            duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
            return TranscriptionResult(
                text="",
                detected_language=language_hint or "hi",
                confidence=0.0,
                duration_ms=duration_ms,
                needs_clarification=True,
                clarification_prompt=(
                    "आवाज़ पहचान सेवा वर्तमान में अनुपलब्ध है। कृपया अपना प्रश्न लिखकर भेजें।"
                    if (language_hint or "hi") == "hi"
                    else "Voice transcription service is temporarily unavailable. Please type your query."
                ),
            )

        # 2. Call Groq Whisper API
        headers = {
            "Authorization": f"Bearer {self.api_key}",
        }

        data: dict[str, Any] = {
            "model": self.model,
            "response_format": "verbose_json",
        }
        if language_hint and language_hint in ("hi", "en"):
            data["language"] = language_hint

        async def _call_api(http_client: httpx.AsyncClient) -> TranscriptionResult:
            attempt = 0
            while attempt <= self.max_retries:
                try:
                    # Form multipart payload
                    files = {
                        "file": (filename, io.BytesIO(audio_bytes), mime_type),
                    }
                    resp = await http_client.post(
                        self.endpoint,
                        headers=headers,
                        data=data,
                        files=files,
                        timeout=self.timeout_seconds,
                    )

                    duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

                    if resp.status_code == 200:
                        payload = resp.json()
                        text = payload.get("text", "").strip()

                        if not text:
                            return TranscriptionResult(
                                text="",
                                detected_language=language_hint or "hi",
                                confidence=0.0,
                                duration_ms=duration_ms,
                                needs_clarification=True,
                                clarification_prompt=(
                                    "आपकी आवाज़ स्पष्ट नहीं सुनाई दी। कृपया शांत वातावरण में दोबारा बोलें।"
                                    if (language_hint or "hi") == "hi"
                                    else "Audio could not be transcribed clearly. Please record in a quieter space."
                                ),
                                raw_response=payload,
                            )

                        detected_lang = detect_language_from_text(text, default_lang=language_hint or "hi")
                        
                        # Estimate confidence: verbose_json contains segments with avg_logprob
                        segments = payload.get("segments", [])
                        confidence = 0.92  # High baseline for clear Whisper transcription
                        if segments:
                            logprobs = [s.get("avg_logprob", -0.3) for s in segments if "avg_logprob" in s]
                            if logprobs:
                                avg_lp = sum(logprobs) / len(logprobs)
                                # Logprob typically between 0 (very high) to -1.5 (low)
                                confidence = max(0.2, min(0.99, round(1.0 + (avg_lp / 2.0), 2)))

                        needs_clarification = confidence < 0.40 or len(text.split()) < 2
                        clarification_prompt = None
                        if needs_clarification:
                            clarification_prompt = (
                                f'क्या आपका मतलब था: "{text}"? कृपया पुष्टि करें या दोबारा बोलें।'
                                if detected_lang == "hi"
                                else f'Did you mean: "{text}"? Please confirm or clarify.'
                            )

                        return TranscriptionResult(
                            text=text,
                            detected_language=detected_lang,
                            confidence=confidence,
                            duration_ms=duration_ms,
                            needs_clarification=needs_clarification,
                            clarification_prompt=clarification_prompt,
                            raw_response=payload,
                        )

                    # Transient retryable codes (429, 500, 502, 503, 504)
                    if resp.status_code in {429, 500, 502, 503, 504} and attempt < self.max_retries:
                        delay = calculate_retry_delay(attempt)
                        logger.warning(
                            "Groq Whisper transient %d (attempt %d/%d). Retrying in %.2fs (key: %s)...",
                            resp.status_code,
                            attempt + 1,
                            self.max_retries + 1,
                            delay,
                            mask_api_key(self.api_key),
                        )
                        await asyncio.sleep(delay)
                        attempt += 1
                        continue

                    logger.error(
                        "Groq Whisper API error: status %d (key: %s)",
                        resp.status_code,
                        mask_api_key(self.api_key),
                    )
                    break

                except (httpx.TimeoutException, httpx.NetworkError) as exc:
                    if attempt < self.max_retries:
                        delay = calculate_retry_delay(attempt)
                        logger.warning(
                            "Groq Whisper network error %s (attempt %d/%d). Retrying in %.2fs...",
                            type(exc).__name__,
                            attempt + 1,
                            self.max_retries + 1,
                            delay,
                        )
                        await asyncio.sleep(delay)
                        attempt += 1
                        continue
                    logger.error("Groq Whisper connection timed out: %s", exc)
                    break
                except Exception as exc:  # noqa: BLE001
                    logger.error("Groq Whisper transcription exception: %s", exc)
                    break

            duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
            return TranscriptionResult(
                text="",
                detected_language=language_hint or "hi",
                confidence=0.0,
                duration_ms=duration_ms,
                needs_clarification=True,
                clarification_prompt=(
                    "ऑडियो प्रोसेस करने में समस्या आई। कृपया दोबारा प्रयास करें या टेक्स्ट में लिखें।"
                    if (language_hint or "hi") == "hi"
                    else "There was an issue processing the audio recording. Please retry or enter text."
                ),
            )

        if client is not None:
            return await _call_api(client)

        async with httpx.AsyncClient() as new_client:
            return await _call_api(new_client)
