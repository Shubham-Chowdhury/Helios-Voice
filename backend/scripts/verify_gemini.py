"""Safe CLI verification utility for Google Gemini Provider (Never reveals secrets)."""

import asyncio
import sys
from pathlib import Path

# Ensure backend root is on sys.path
backend_path = Path(__file__).resolve().parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from app.services.llm.gemini_provider import GeminiProvider, mask_api_key


async def main():
    print("=" * 65)
    print("Helios Find My Yojna — Google Gemini Provider Connectivity Check")
    print("=" * 65)

    provider = GeminiProvider()

    print(f"Model Configured   : {provider.model}")
    print(f"Timeout (seconds)  : {provider.timeout_seconds}s")
    print(f"API Key Present    : {bool(provider.api_key)}")
    print(f"API Key Masked     : {mask_api_key(provider.api_key)}")

    if not provider.is_configured():
        print("\n[INFO] Gemini provider is currently UNCONFIGURED (Offline Mode).")
        print("Helios will utilize its built-in deterministic RAG generator.")
        print("\nTo enable real Gemini integration:")
        print("1. Create or edit backend/.env")
        print("2. Set: GEMINI_API_KEY=<your-secret-api-key>")
        print("3. Re-run: python scripts/verify_gemini.py")
        print("=" * 65)
        return

    print("\nSending safe 1-token diagnostic probe to Gemini API...")
    result = await provider.verify_connectivity()

    print(f"Connection Status  : {result.get('status').upper()}")
    if "latency_ms" in result:
        print(f"Latency            : {result.get('latency_ms')} ms")
    if "http_status" in result:
        print(f"HTTP Status Code   : {result.get('http_status')}")
    print(f"Details            : {result.get('message')}")
    print("=" * 65)


if __name__ == "__main__":
    asyncio.run(main())
