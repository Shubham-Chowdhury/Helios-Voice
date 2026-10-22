"""Safe CLI verification utility for GroqCloud LLM Provider (Never reveals secrets)."""

import asyncio
import sys
from pathlib import Path

# Ensure backend root is on sys.path
backend_path = Path(__file__).resolve().parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

# Ensure Windows stdout handles UTF-8 (rupee symbols, non-breaking hyphens, etc.)
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from app.services.llm.groq_provider import GroqProvider, mask_api_key



async def main() -> int:
    print("=" * 68)
    print("Helios Find My Yojna — GroqCloud Provider Connectivity Check")
    print("=" * 68)

    provider = GroqProvider()

    print("Provider           : GroqCloud (OpenAI-compatible REST API)")
    print(f"Model Configured   : {provider.model}")
    print(f"Endpoint           : {provider.chat_endpoint}")
    print(f"Timeout (seconds)  : {provider.timeout_seconds}s")
    print(f"API Key Present    : {bool(provider.api_key)}")
    print(f"API Key Masked     : {mask_api_key(provider.api_key)}")

    if not provider.is_configured():
        print("\n[INFO] GroqCloud provider is currently UNCONFIGURED (Offline Mode).")
        print("Helios will utilize its built-in deterministic RAG generator.")
        print("\nTo enable GroqCloud integration:")
        print("1. Edit backend/.env")
        print("2. Set: GROQ_API_KEY=<your-secret-groq-key>")
        print("   Set: GROQ_MODEL=openai/gpt-oss-120b")
        print("   Set: GROQ_TIMEOUT_SECONDS=15")
        print("3. Re-run: python scripts/verify_groq.py")
        print("=" * 68)
        return 1

    print("\nSending safe diagnostic probe to GroqCloud API (with bounded retries)...")
    result = await provider.verify_connectivity()

    status = result.get("status", "unknown").upper()
    print(f"Connection Status  : {status}")
    if "retries_used" in result:
        print(f"Retries Used       : {result.get('retries_used')}")
    if "latency_ms" in result:
        print(f"Latency            : {result.get('latency_ms')} ms")
    if "http_status" in result:
        print(f"HTTP Status Code   : {result.get('http_status')}")
    print(f"Details            : {result.get('message')}")

    if result.get("status") == "connected":
        print("\nTesting grounded generation sample with canonical PM-KISAN evidence...")
        sample_ans = await provider.generate_grounded_response(
            query="What is the annual benefit amount under PM-KISAN?",
            retrieved_context="Under PM-KISAN (Pradhan Mantri Kisan Samman Nidhi), eligible farmers receive ₹6,000 per year in three equal installments directly into their bank accounts.",
        )
        if sample_ans:
            print("\nSample Response from GroqCloud:")
            print(f"> {sample_ans[:300]}")
            print("\n[SUCCESS] Live GroqCloud generation succeeded with evidence grounding.")
            print("=" * 68)
            return 0
        else:
            print("\n[WARNING] Diagnostic probe passed, but grounded generation degraded to fallback.")
            print("=" * 68)
            return 1

    if result.get("status") == "rate_limited":
        print("\n[INFO] Upstream GroqCloud rate limit / quota exceeded.")
        print("Deterministic Grounded Fallback: ACTIVE & AUTHORITATIVE")
        print("Citizen queries will continue to receive verified, database-grounded answers.")
        print("=" * 68)
        return 1

    if result.get("status") == "auth_error":
        print("\n[ERROR] Authentication failed. Please verify that GROQ_API_KEY is valid.")
        print("=" * 68)
        return 1

    if result.get("status") == "unsupported_model":
        print(f"\n[ERROR] Model '{provider.model}' is not supported by GroqCloud.")
        print("Please choose a supported model from https://console.groq.com/docs/models.")
        print("=" * 68)
        return 1

    print("\n[INFO] Deterministic Grounded Fallback: ACTIVE & AUTHORITATIVE")
    print("Citizen queries will continue to receive verified, database-grounded answers without interruption.")
    print("=" * 68)
    return 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
