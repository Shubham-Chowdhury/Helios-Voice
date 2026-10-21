"""Google Gemini LLM Provider with Strict Grounding, Exponential Backoff, and Graceful Fallback."""

import asyncio
import logging
import random
import time
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

GEMINI_API_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

# Transient HTTP errors that should be retried with exponential backoff & jitter
TRANSIENT_STATUS_CODES = {429, 500, 502, 503, 504}

# Permanent errors that must NOT be retried (fail fast to avoid delaying requests)
NON_RETRYABLE_STATUS_CODES = {400, 401, 403, 404, 422}


def mask_api_key(key: str | None) -> str:
    """Mask sensitive API keys for safe logging and status reporting."""
    if not key:
        return "<none>"
    clean = key.strip()
    if len(clean) <= 8:
        return "***"
    return f"{clean[:4]}...{clean[-4:]}"


def calculate_retry_delay(
    attempt: int,
    base_delay: float = 1.0,
    max_delay: float = 4.0,
    retry_after: str | None = None,
) -> float:
    """Calculate exponential backoff delay with jitter, respecting Retry-After where available."""
    if retry_after:
        try:
            val = float(retry_after.strip())
            if 0.0 < val <= 10.0:
                return val
        except (ValueError, TypeError):
            pass
    exp_backoff = base_delay * (2 ** attempt)
    jitter = random.uniform(0.1, 0.4)
    return min(max_delay, exp_backoff + jitter)


_UNSET = object()


class GeminiProvider:
    """Backend-only integration with Google Gemini Generative Language REST API."""

    def __init__(
        self,
        api_key: Any = _UNSET,
        model: str | None = None,
        timeout_seconds: float | None = None,
        temperature: float | None = None,
        max_output_tokens: int | None = None,
        max_retries: int = 2,
    ):
        self.api_key = settings.GEMINI_API_KEY if api_key is _UNSET else api_key
        self.model = model or settings.GEMINI_MODEL or "gemini-3.8-flash"
        self.timeout_seconds = (
            timeout_seconds if timeout_seconds is not None else settings.GEMINI_TIMEOUT_SECONDS
        )
        self.temperature = (
            temperature if temperature is not None else settings.GEMINI_TEMPERATURE
        )
        self.max_output_tokens = (
            max_output_tokens if max_output_tokens is not None else settings.GEMINI_MAX_OUTPUT_TOKENS
        )
        self.max_retries = max_retries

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

        Features bounded retries with exponential backoff for transient 503/429/5xx errors.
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
            attempt = 0
            while attempt <= self.max_retries:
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
                        return None

                    # Fast fail on non-retryable errors
                    if resp.status_code in NON_RETRYABLE_STATUS_CODES:
                        logger.warning(
                            "Gemini API returned non-retryable status %d (%s). Degrading to deterministic fallback.",
                            resp.status_code,
                            mask_api_key(self.api_key),
                        )
                        return None

                    # Handle transient errors (503 high demand, 429 rate limit, 500 internal)
                    if resp.status_code in TRANSIENT_STATUS_CODES:
                        if attempt < self.max_retries:
                            retry_hdr = resp.headers.get("retry-after") or resp.headers.get("Retry-After")
                            delay = calculate_retry_delay(attempt, retry_after=retry_hdr)
                            logger.info(
                                "Gemini API returned transient %d (attempt %d/%d). Retrying in %.2fs (key: %s)...",
                                resp.status_code,
                                attempt + 1,
                                self.max_retries + 1,
                                delay,
                                mask_api_key(self.api_key),
                            )
                            await asyncio.sleep(delay)
                            attempt += 1
                            continue

                        logger.warning(
                            "Gemini API transient error %d persisted after %d retries. Degrading to deterministic fallback.",
                            resp.status_code,
                            self.max_retries,
                        )
                        return None

                    logger.warning(
                        "Gemini API unexpected status code %d. Degrading to deterministic fallback.",
                        resp.status_code,
                    )
                    return None

                except (httpx.TimeoutException, httpx.NetworkError) as exc:
                    if attempt < self.max_retries:
                        delay = calculate_retry_delay(attempt)
                        logger.info(
                            "Gemini API connection %s (attempt %d/%d). Retrying in %.2fs...",
                            type(exc).__name__,
                            attempt + 1,
                            self.max_retries + 1,
                            delay,
                        )
                        await asyncio.sleep(delay)
                        attempt += 1
                        continue

                    logger.warning(
                        "Gemini API call timed out or network error after %d retries: %s",
                        self.max_retries,
                        type(exc).__name__,
                    )
                    return None
                except Exception as exc:  # noqa: BLE001
                    logger.warning(
                        "Gemini API call failed with exception: %s (key: %s)",
                        type(exc).__name__,
                        mask_api_key(self.api_key),
                    )
                    return None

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
            attempt = 0
            while attempt <= self.max_retries:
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
                            "retries_used": attempt,
                            "message": "Gemini API authenticated and responding normally.",
                        }

                    err_data = resp.json().get("error", {}) if resp.headers.get("content-type", "").startswith("application/json") else {}
                    err_msg = err_data.get("message", f"HTTP {resp.status_code}")

                    # Fast-fail for non-retryable errors (invalid key, bad model name, forbidden)
                    if resp.status_code in NON_RETRYABLE_STATUS_CODES:
                        return {
                            "configured": True,
                            "status": "error",
                            "model": self.model,
                            "key_masked": mask_api_key(self.api_key),
                            "http_status": resp.status_code,
                            "latency_ms": latency_ms,
                            "retries_used": attempt,
                            "retryable": False,
                            "message": f"Non-retryable error from Gemini API: {err_msg}",
                        }

                    # Transient error retry
                    if resp.status_code in TRANSIENT_STATUS_CODES and attempt < self.max_retries:
                        retry_hdr = resp.headers.get("retry-after") or resp.headers.get("Retry-After")
                        delay = calculate_retry_delay(attempt, retry_after=retry_hdr)
                        await asyncio.sleep(delay)
                        attempt += 1
                        continue

                    # Exhausted transient retries
                    return {
                        "configured": True,
                        "status": "transient_unavailable" if resp.status_code in TRANSIENT_STATUS_CODES else "error",
                        "model": self.model,
                        "key_masked": mask_api_key(self.api_key),
                        "http_status": resp.status_code,
                        "latency_ms": latency_ms,
                        "retries_used": attempt,
                        "retryable": resp.status_code in TRANSIENT_STATUS_CODES,
                        "message": (
                            f"Gemini API returned HTTP {resp.status_code} ({err_msg}). "
                            "Spikes in demand or transient errors are handled via deterministic fallback."
                        ),
                    }

                except (httpx.TimeoutException, httpx.NetworkError) as exc:
                    if attempt < self.max_retries:
                        delay = calculate_retry_delay(attempt)
                        await asyncio.sleep(delay)
                        attempt += 1
                        continue

                    return {
                        "configured": True,
                        "status": "timeout" if isinstance(exc, httpx.TimeoutException) else "network_error",
                        "model": self.model,
                        "key_masked": mask_api_key(self.api_key),
                        "retries_used": attempt,
                        "retryable": True,
                        "message": f"Request failed after {attempt} retries: {type(exc).__name__}",
                    }
                except Exception as exc:  # noqa: BLE001
                    return {
                        "configured": True,
                        "status": "error",
                        "model": self.model,
                        "key_masked": mask_api_key(self.api_key),
                        "message": f"Connection test failed: {type(exc).__name__}",
                    }

            return {
                "configured": True,
                "status": "error",
                "model": self.model,
                "key_masked": mask_api_key(self.api_key),
                "message": "Retries exhausted.",
            }

        if client is not None:
            return await _test_call(client)

        async with httpx.AsyncClient() as new_client:
            return await _test_call(new_client)
