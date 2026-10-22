"""GroqCloud LLM Provider with Strict Evidence Grounding, Exponential Backoff, and Graceful Fallback."""

import asyncio
import logging
import random
import re
import time
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

# Transient HTTP errors that should be retried with exponential backoff & jitter
TRANSIENT_STATUS_CODES = {429, 500, 502, 503, 504}

# Permanent errors that must NOT be retried (fail fast to avoid delaying requests)
NON_RETRYABLE_STATUS_CODES = {400, 401, 403, 404, 422}

_UNSET = object()


def mask_api_key(key: str | None) -> str:
    """Mask sensitive API keys for safe logging and status reporting (never leaks secret)."""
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


def validate_provider_output(text: str | None) -> bool:
    """Validate model output before returning to ensure grounding and prevent degenerate responses."""
    if not text or not isinstance(text, str):
        return False
    clean = text.strip()
    # Output must have substance (at least 15 characters)
    if len(clean) < 15:
        return False
    # Check for empty response artifacts
    if clean.lower() in {"null", "none", "undefined", "{}", "[]", "n/a"}:
        return False
    # Check for explicit hallucinated guarantees that violate statutory policy
    if re.search(r"\b(i guarantee you will (?:receive|get)|100% guaranteed approval)\b", clean, re.IGNORECASE):
        logger.warning("Groq output validation failed: output contains prohibited guarantee claims.")
        return False
    return True


class GroqProvider:
    """Backend-only integration with GroqCloud OpenAI-compatible REST API."""

    def __init__(
        self,
        api_key: Any = _UNSET,
        model: str | None = None,
        base_url: str | None = None,
        timeout_seconds: float | None = None,
        temperature: float | None = None,
        max_output_tokens: int | None = None,
        max_retries: int = 2,
    ):
        self.api_key = settings.GROQ_API_KEY if api_key is _UNSET else api_key
        self.model = model or settings.GROQ_MODEL or "openai/gpt-oss-120b"
        self.base_url = (base_url or settings.GROQ_BASE_URL or "https://api.groq.com/openai/v1").rstrip("/")
        self.timeout_seconds = (
            timeout_seconds if timeout_seconds is not None else settings.GROQ_TIMEOUT_SECONDS
        )
        self.temperature = (
            temperature if temperature is not None else settings.GROQ_TEMPERATURE
        )
        self.max_output_tokens = (
            max_output_tokens if max_output_tokens is not None else settings.GROQ_MAX_OUTPUT_TOKENS
        )
        self.max_retries = max_retries

    def is_configured(self) -> bool:
        """Check whether a non-placeholder GroqCloud API key is configured."""
        if not self.api_key:
            return False
        clean = self.api_key.strip()
        if not clean or clean.startswith(("your_", "your-")) or "placeholder" in clean.lower():
            return False
        return len(clean) >= 15

    @property
    def chat_endpoint(self) -> str:
        """Return the chat completions endpoint."""
        return f"{self.base_url}/chat/completions"

    async def generate_grounded_response(
        self,
        query: str,
        retrieved_context: str,
        client: httpx.AsyncClient | None = None,
    ) -> str | None:
        """Call GroqCloud chat completions to synthesize a response strictly bounded by retrieved evidence.

        Features bounded retries with exponential backoff for transient 503/429/5xx errors.
        Returns None if provider is unconfigured, times out, rate-limited, or fails, triggering deterministic fallback.
        """
        if not self.is_configured():
            return None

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
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": user_content},
            ],
            "temperature": self.temperature,
            "max_tokens": self.max_output_tokens,
        }

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}",
        }

        async def _perform_request(http_client: httpx.AsyncClient) -> str | None:
            attempt = 0
            while attempt <= self.max_retries:
                try:
                    resp = await http_client.post(
                        self.chat_endpoint,
                        json=payload,
                        headers=headers,
                        timeout=self.timeout_seconds,
                    )

                    if resp.status_code == 200:
                        data = resp.json()
                        choices = data.get("choices", [])
                        if choices:
                            message = choices[0].get("message", {})
                            content = message.get("content")
                            if content and validate_provider_output(content):
                                return content.strip()
                            logger.warning("GroqCloud response failed output validation or was empty.")
                        return None

                    # Fast fail on non-retryable errors
                    if resp.status_code in NON_RETRYABLE_STATUS_CODES:
                        err_data = resp.json().get("error", {}) if "application/json" in resp.headers.get("content-type", "") else {}
                        err_msg = err_data.get("message", f"HTTP {resp.status_code}")
                        logger.warning(
                            "GroqCloud API returned non-retryable status %d (%s) [key: %s]. Degrading to deterministic fallback.",
                            resp.status_code,
                            err_msg,
                            mask_api_key(self.api_key),
                        )
                        return None

                    # Handle transient errors (429 rate limit / quota, 500, 502, 503, 504)
                    if resp.status_code in TRANSIENT_STATUS_CODES:
                        if attempt < self.max_retries:
                            retry_hdr = resp.headers.get("retry-after") or resp.headers.get("Retry-After")
                            delay = calculate_retry_delay(attempt, retry_after=retry_hdr)
                            logger.info(
                                "GroqCloud API returned transient %d (attempt %d/%d). Retrying in %.2fs (key: %s)...",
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
                            "GroqCloud API transient error %d persisted after %d retries. Degrading to deterministic fallback.",
                            resp.status_code,
                            self.max_retries,
                        )
                        return None

                    logger.warning(
                        "GroqCloud API unexpected status code %d. Degrading to deterministic fallback.",
                        resp.status_code,
                    )
                    return None

                except (httpx.TimeoutException, httpx.NetworkError) as exc:
                    if attempt < self.max_retries:
                        delay = calculate_retry_delay(attempt)
                        logger.info(
                            "GroqCloud API connection %s (attempt %d/%d). Retrying in %.2fs...",
                            type(exc).__name__,
                            attempt + 1,
                            self.max_retries + 1,
                            delay,
                        )
                        await asyncio.sleep(delay)
                        attempt += 1
                        continue

                    logger.warning(
                        "GroqCloud API call timed out or network error after %d retries: %s",
                        self.max_retries,
                        type(exc).__name__,
                    )
                    return None
                except Exception as exc:  # noqa: BLE001
                    logger.warning(
                        "GroqCloud API call failed with exception: %s (key: %s)",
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
        """Safely test authenticated GroqCloud chat completion connectivity without leaking secret contents."""
        if not self.is_configured():
            return {
                "provider": "groq",
                "configured": False,
                "status": "unconfigured",
                "model": self.model,
                "key_masked": mask_api_key(self.api_key),
                "message": "GROQ_API_KEY is not set or contains a placeholder value.",
            }

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}",
        }
        test_payload = {
            "model": self.model,
            "messages": [
                {"role": "user", "content": "Respond with 'OK'."}
            ],
            "max_tokens": 150,
            "temperature": 0.0,
        }


        start = time.perf_counter()

        async def _test_call(http_client: httpx.AsyncClient) -> dict[str, Any]:
            attempt = 0
            while attempt <= self.max_retries:
                try:
                    resp = await http_client.post(
                        self.chat_endpoint,
                        json=test_payload,
                        headers=headers,
                        timeout=self.timeout_seconds,
                    )
                    latency_ms = round((time.perf_counter() - start) * 1000, 2)

                    if resp.status_code == 200:
                        data = resp.json()
                        choices = data.get("choices", [])
                        content = ""
                        if choices:
                            content = choices[0].get("message", {}).get("content", "").strip()

                        if not content:
                            return {
                                "provider": "groq",
                                "configured": True,
                                "status": "malformed_response",
                                "model": self.model,
                                "key_masked": mask_api_key(self.api_key),
                                "http_status": 200,
                                "latency_ms": latency_ms,
                                "retries_used": attempt,
                                "message": "GroqCloud responded with HTTP 200 but content was empty.",
                            }

                        return {
                            "provider": "groq",
                            "configured": True,
                            "status": "connected",
                            "model": self.model,
                            "key_masked": mask_api_key(self.api_key),
                            "latency_ms": latency_ms,
                            "retries_used": attempt,
                            "http_status": 200,
                            "sample_output": content[:60],
                            "message": "GroqCloud API authenticated and generated completion successfully.",
                        }

                    # Parse error details if available
                    err_data = resp.json().get("error", {}) if "application/json" in resp.headers.get("content-type", "") else {}
                    err_msg = err_data.get("message", f"HTTP {resp.status_code}")

                    # 401 Authentication Failure
                    if resp.status_code == 401:
                        return {
                            "provider": "groq",
                            "configured": True,
                            "status": "auth_error",
                            "model": self.model,
                            "key_masked": mask_api_key(self.api_key),
                            "http_status": 401,
                            "latency_ms": latency_ms,
                            "retries_used": attempt,
                            "retryable": False,
                            "message": f"Authentication failed: {err_msg}. Please verify GROQ_API_KEY.",
                        }

                    # 403 Permission Denied
                    if resp.status_code == 403:
                        return {
                            "provider": "groq",
                            "configured": True,
                            "status": "permission_denied",
                            "model": self.model,
                            "key_masked": mask_api_key(self.api_key),
                            "http_status": 403,
                            "latency_ms": latency_ms,
                            "retries_used": attempt,
                            "retryable": False,
                            "message": f"Permission denied: {err_msg}.",
                        }

                    # 404 Unsupported Model or Invalid Endpoint
                    if resp.status_code == 404:
                        return {
                            "provider": "groq",
                            "configured": True,
                            "status": "unsupported_model",
                            "model": self.model,
                            "key_masked": mask_api_key(self.api_key),
                            "http_status": 404,
                            "latency_ms": latency_ms,
                            "retries_used": attempt,
                            "retryable": False,
                            "message": f"Model or resource not found (HTTP 404): {err_msg}.",
                        }

                    # Other 4xx non-retryable
                    if resp.status_code in NON_RETRYABLE_STATUS_CODES:
                        return {
                            "provider": "groq",
                            "configured": True,
                            "status": "error",
                            "model": self.model,
                            "key_masked": mask_api_key(self.api_key),
                            "http_status": resp.status_code,
                            "latency_ms": latency_ms,
                            "retries_used": attempt,
                            "retryable": False,
                            "message": f"Non-retryable client error from GroqCloud: {err_msg}",
                        }

                    # 429 Rate limit / Quota exceeded
                    if resp.status_code == 429:
                        if attempt < self.max_retries:
                            retry_hdr = resp.headers.get("retry-after") or resp.headers.get("Retry-After")
                            delay = calculate_retry_delay(attempt, retry_after=retry_hdr)
                            await asyncio.sleep(delay)
                            attempt += 1
                            continue

                        return {
                            "provider": "groq",
                            "configured": True,
                            "status": "rate_limited",
                            "model": self.model,
                            "key_masked": mask_api_key(self.api_key),
                            "http_status": 429,
                            "latency_ms": latency_ms,
                            "retries_used": attempt,
                            "retryable": True,
                            "message": (
                                f"GroqCloud rate limit or quota exceeded (HTTP 429): {err_msg}. "
                                "Requests safely fall back to the deterministic RAG generator."
                            ),
                        }

                    # 5xx Transient server error
                    if resp.status_code in TRANSIENT_STATUS_CODES and attempt < self.max_retries:
                        retry_hdr = resp.headers.get("retry-after") or resp.headers.get("Retry-After")
                        delay = calculate_retry_delay(attempt, retry_after=retry_hdr)
                        await asyncio.sleep(delay)
                        attempt += 1
                        continue

                    # Exhausted transient retries
                    return {
                        "provider": "groq",
                        "configured": True,
                        "status": "transient_unavailable" if resp.status_code in TRANSIENT_STATUS_CODES else "error",
                        "model": self.model,
                        "key_masked": mask_api_key(self.api_key),
                        "http_status": resp.status_code,
                        "latency_ms": latency_ms,
                        "retries_used": attempt,
                        "retryable": resp.status_code in TRANSIENT_STATUS_CODES,
                        "message": (
                            f"GroqCloud returned HTTP {resp.status_code} ({err_msg}). "
                            "Transient demand or server errors fall back to deterministic RAG."
                        ),
                    }

                except (httpx.TimeoutException, httpx.NetworkError) as exc:
                    if attempt < self.max_retries:
                        delay = calculate_retry_delay(attempt)
                        await asyncio.sleep(delay)
                        attempt += 1
                        continue

                    is_timeout = isinstance(exc, httpx.TimeoutException)
                    return {
                        "provider": "groq",
                        "configured": True,
                        "status": "timeout" if is_timeout else "network_error",
                        "model": self.model,
                        "key_masked": mask_api_key(self.api_key),
                        "retries_used": attempt,
                        "retryable": True,
                        "message": f"Connection { 'timed out' if is_timeout else 'failed with network error' } after {attempt} retries: {type(exc).__name__}",
                    }
                except Exception as exc:  # noqa: BLE001
                    return {
                        "provider": "groq",
                        "configured": True,
                        "status": "error",
                        "model": self.model,
                        "key_masked": mask_api_key(self.api_key),
                        "message": f"Verification call failed: {type(exc).__name__}",
                    }

            return {
                "provider": "groq",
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
