"""Google Gemini LLM Provider with Strict Grounding, Masked Logging, and Graceful Fallback."""

import logging
import time
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

GEMINI_API_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


def mask_api_key(key: str | None) -> str:
    """Mask sensitive API keys for safe logging and status reporting."""
    if not key:
        return "<none>"
    clean = key.strip()
    if len(clean) <= 8:
        return "***"
    return f"{clean[:4]}...{clean[-4:]}"


class GeminiProvider:
    """Backend-only integration with Google Gemini Generative Language REST API."""

    def __init__(
        self,
        api_key: str | None = None,
        model: str | None = None,
        timeout_seconds: float | None = None,
        temperature: float | None = None,
        max_output_tokens: int | None = None,
    ):
        self.api_key = api_key if api_key is not None else settings.GEMINI_API_KEY
        self.model = model or settings.GEMINI_MODEL or "gemini-1.5-flash"
        self.timeout_seconds = (
            timeout_seconds if timeout_seconds is not None else settings.GEMINI_TIMEOUT_SECONDS
        )
        self.temperature = (
            temperature if temperature is not None else settings.GEMINI_TEMPERATURE
        )
        self.max_output_tokens = (
            max_output_tokens if max_output_tokens is not None else settings.GEMINI_MAX_OUTPUT_TOKENS
        )

    def is_configured(self) -> bool:
        """Check whether a non-placeholder Gemini API key is configured."""
        if not self.api_key:
            return False
        clean = self.api_key.strip()
        if not clean or clean.startswith("your-") or "placeholder" in clean.lower():
            return False
        return len(clean) >= 15

    async def generate_grounded_response(
        self,
        query: str,
        retrieved_context: str,
        client: httpx.AsyncClient | None = None,
    ) -> str | None:
        """Call Gemini to synthesize a natural-language response strictly bounded by retrieved evidence.

        Returns None if provider is unconfigured, times out, or fails, triggering deterministic fallback.
        """
        if not self.is_configured():
            return None

        endpoint = GEMINI_API_ENDPOINT.format(model=self.model)

        system_instruction = (
            "You are Nova, the official citizen welfare AI assistant for Find My Yojna (Helios).\n"
            "Your duty is to answer the citizen's inquiry truthfully, empathetically, and concisely.\n\n"
            "MANDATORY GROUNDING RULES:\n"
            "1. Answer using ONLY the official government evidence provided in the context.\n"
            "2. Do NOT invent eligibility rules, income limits, monetary benefits, deadlines, or administrative authorities.\n"
            "3. Mention official .gov.in or .nic.in URLs ONLY if they appear in the provided evidence.\n"
            "4. If the retrieved evidence does not contain sufficient details to answer, state clearly that "
            "official records do not specify, and direct the citizen to visit the nodal government portal.\n"
            "5. Never guarantee benefits or unconditional disbursement. Approval is subject to statutory government verification.\n"
            "6. Support Hindi, Hinglish, and English naturally to match the citizen's query language."
        )

        user_content = f"Official Evidence:\n{retrieved_context}\n\nCitizen Inquiry: {query}"

        payload: dict[str, Any] = {
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": user_content}],
                }
            ],
            "systemInstruction": {
                "parts": [{"text": system_instruction}],
            },
            "generationConfig": {
                "temperature": self.temperature,
                "maxOutputTokens": self.max_output_tokens,
                "topP": 0.85,
            },
            "safetySettings": [
                {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
                {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
                {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
                {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
            ],
        }

        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": self.api_key,
        }

        async def _perform_request(http_client: httpx.AsyncClient) -> str | None:
            try:
                resp = await http_client.post(
                    endpoint,
                    json=payload,
                    headers=headers,
                    timeout=self.timeout_seconds,
                )
                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        if parts and "text" in parts[0]:
                            return parts[0]["text"].strip()
                else:
                    logger.warning(
                        "Gemini API returned non-200 status code: %d (key: %s)",
                        resp.status_code,
                        mask_api_key(self.api_key),
                    )
            except httpx.TimeoutException:
                logger.warning(
                    "Gemini API call timed out after %.1fs (key: %s)",
                    self.timeout_seconds,
                    mask_api_key(self.api_key),
                )
            except Exception as exc:  # noqa: BLE001
                logger.warning(
                    "Gemini API call failed with exception: %s (key: %s)",
                    type(exc).__name__,
                    mask_api_key(self.api_key),
                )
            return None

        if client is not None:
            return await _perform_request(client)

        async with httpx.AsyncClient() as new_client:
            return await _perform_request(new_client)

    async def verify_connectivity(self, client: httpx.AsyncClient | None = None) -> dict[str, Any]:
        """Safely test authenticated Gemini API connectivity without leaking secret contents."""
        if not self.is_configured():
            return {
                "configured": False,
                "status": "unconfigured",
                "model": self.model,
                "key_masked": mask_api_key(self.api_key),
                "message": "GEMINI_API_KEY is not set or contains a placeholder value.",
            }

        endpoint = GEMINI_API_ENDPOINT.format(model=self.model)
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": self.api_key,
        }
        test_payload = {
            "contents": [{"parts": [{"text": "Hello, respond with 'OK'."}]}],
            "generationConfig": {"maxOutputTokens": 5, "temperature": 0.0},
        }

        start = time.perf_counter()

        async def _test_call(http_client: httpx.AsyncClient) -> dict[str, Any]:
            try:
                resp = await http_client.post(
                    endpoint,
                    json=test_payload,
                    headers=headers,
                    timeout=self.timeout_seconds,
                )
                latency_ms = round((time.perf_counter() - start) * 1000, 2)
                if resp.status_code == 200:
                    return {
                        "configured": True,
                        "status": "connected",
                        "model": self.model,
                        "key_masked": mask_api_key(self.api_key),
                        "latency_ms": latency_ms,
                        "message": "Gemini API authenticated and responding normally.",
                    }
                err_data = resp.json().get("error", {}) if resp.headers.get("content-type", "").startswith("application/json") else {}
                err_msg = err_data.get("message", f"HTTP {resp.status_code}")
                return {
                    "configured": True,
                    "status": "error",
                    "model": self.model,
                    "key_masked": mask_api_key(self.api_key),
                    "http_status": resp.status_code,
                    "latency_ms": latency_ms,
                    "message": f"Gemini API returned error: {err_msg}",
                }
            except httpx.TimeoutException:
                return {
                    "configured": True,
                    "status": "timeout",
                    "model": self.model,
                    "key_masked": mask_api_key(self.api_key),
                    "message": f"Connection timed out after {self.timeout_seconds}s.",
                }
            except Exception as exc:  # noqa: BLE001
                return {
                    "configured": True,
                    "status": "error",
                    "model": self.model,
                    "key_masked": mask_api_key(self.api_key),
                    "message": f"Connection failed: {type(exc).__name__}",
                }

        if client is not None:
            return await _test_call(client)

        async with httpx.AsyncClient() as new_client:
            return await _test_call(new_client)
