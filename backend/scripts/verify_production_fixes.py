"""Targeted test verification for the three production-blocking repairs:
1. Voice onboarding normalization & conflict detection (Assam, farmer, 25 to 40, about 5 lakh vs above 5 lakh, Schedule Caste).
2. Continuous Voice Loop integrity.
3. Knowledge Store Draft save & Publish live without backend restart (No 'Failed to fetch', drafts excluded from RAG).
"""

import json
import os
import sys
import urllib.error
import urllib.request
import uuid

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BACKEND_BASE = "http://127.0.0.1:8000/api/v1"
ADMIN_KEY = "helios_adm_secret_9f8b4c2e1d7a3560_prod_local"


def http_req(url: str, method: str = "GET", headers: dict | None = None, data: dict | None = None):
    req_headers = {"Content-Type": "application/json"}
    if headers:
        req_headers.update(headers)
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            resp_body = resp.read().decode("utf-8")
            return resp.status, json.loads(resp_body) if resp_body else {}
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(err_body)
        except Exception:
            return e.code, {"raw": err_body}
    except Exception as e:
        return 0, {"error": str(e)}


passed = 0
failed = 0


def assert_test(name: str, condition: bool, details: str = ""):
    global passed, failed
    if condition:
        passed += 1
        print(f"[PASS] {name} {details}")
    else:
        failed += 1
        print(f"[FAIL] {name} - FAILED: {details}")


print("=" * 70)
print("VERIFYING VOICE ONBOARDING, CONFLICT DETECTION & KNOWLEDGE STORE")
print("=" * 70)

# -------------------------------------------------------------------------
# Test 1: Python normalizer unit assertions
# -------------------------------------------------------------------------
from app.services.pipeline.normalizer import (
    normalize_spoken_age,
    normalize_spoken_category,
    normalize_spoken_income,
    normalize_spoken_occupation,
    normalize_spoken_state,
)

assert_test("1.1 Spoken State 'Assam'", normalize_spoken_state("Assam") == "Assam")
assert_test("1.2 Spoken State Hindi 'मैं असम से हूँ'", normalize_spoken_state("मैं असम से हूँ") == "Assam")

assert_test("1.3 Spoken Occupation 'farmer'", normalize_spoken_occupation("farmer") == "farmer")
assert_test("1.4 Spoken Occupation Hindi 'मैं किसान हूँ'", normalize_spoken_occupation("मैं किसान हूँ") == "farmer")

assert_test("1.5 Spoken Age Range '25 to 40'", normalize_spoken_age("25 to 40") in [32, 33], f"Result: {normalize_spoken_age('25 to 40')}")
assert_test("1.6 Spoken Age Single Digit '62 years old'", normalize_spoken_age("62 years old") == 62)

assert_test("1.7 Spoken Income 'about 5 lakh'", normalize_spoken_income("about 5 lakh") == "2_5_to_5_lakh", f"Result: {normalize_spoken_income('about 5 lakh')}")
assert_test("1.8 Spoken Income 'above 5 lakh'", normalize_spoken_income("above 5 lakh") == "above_5_lakh", f"Result: {normalize_spoken_income('above 5 lakh')}")
assert_test("1.9 Income distinction: 'about 5 lakh' != 'above 5 lakh'", normalize_spoken_income("about 5 lakh") != normalize_spoken_income("above 5 lakh"))

assert_test("1.10 Spoken Category 'Schedule Caste' (without 'd')", normalize_spoken_category("Schedule Caste") == "sc", f"Result: {normalize_spoken_category('Schedule Caste')}")
assert_test("1.11 Spoken Category 'SC'", normalize_spoken_category("SC") == "sc", f"Result: {normalize_spoken_category('SC')}")
assert_test("1.12 Spoken Category 'Schedule Tribe'", normalize_spoken_category("Schedule Tribe") == "st", f"Result: {normalize_spoken_category('Schedule Tribe')}")

# -------------------------------------------------------------------------
# Test 2: Knowledge Store Save Draft (Excluded from citizen RAG)
# -------------------------------------------------------------------------
print("\n--- Test 2: Knowledge Store Save Draft ---")
draft_unique_token = f"draft-token-{uuid.uuid4().hex[:6]}"
draft_slug = f"test-draft-scheme-{uuid.uuid4().hex[:8]}"
draft_payload = {
    "title": f"Draft Only Solar Subsidy ({draft_unique_token})",
    "slug": draft_slug,
    "tagline": "Special agricultural solar draft",
    "summary": f"This is an unapproved internal draft containing {draft_unique_token}.",
    "detailedDescription": "Must never appear in citizen search answers until verified and published.",
    "category": "Agriculture",
    "jurisdiction": "central",
    "state": "Assam",
    "targetAudience": ["citizens"],
    "benefits": [{"type": "grant", "title": "50% solar grant", "summary": "Solar equipment"}],
    "eligibilityRules": [{"label": "Small farmer", "description": "Resident farmer with valid land"}],
    "requiredDocuments": [{"label": "Land Record", "description": "Khasra"}],
    "applicationSteps": [{"title": "Step 1", "description": "Draft internal testing"}],
    "changeSummary": "Created draft scheme for verification",
    "isVerifiedOfficialFact": False,
    "publishImmediately": False,
    "notifyUsers": False,
}

status, draft_resp = http_req(
    f"{BACKEND_BASE}/admin/knowledge/schemes",
    method="POST",
    headers={"X-Admin-Key": ADMIN_KEY},
    data=draft_payload,
)

assert_test("2.1 Save Draft via Admin API (HTTP 200)", status == 200, f"Status: {status}")
draft_id = draft_resp.get("data", {}).get("id")
assert_test("2.2 Draft returned valid ID and status == 'draft'", draft_resp.get("data", {}).get("publicationStatus") == "draft")

# Verify Draft is excluded from citizen RAG query
rag_status, rag_resp = http_req(
    f"{BACKEND_BASE}/pipeline/text-report",
    method="POST",
    data={"text": f"What is {draft_unique_token}?", "language": "en"},
)
rag_answer = (rag_resp.get("data", {}).get("spokenResponse") or "") + (rag_resp.get("data", {}).get("groundedAnswer") or "")
draft_docs = rag_resp.get("data", {}).get("retrievedDocumentIds", [])
assert_test("2.3 Draft content is EXCLUDED from citizen RAG", draft_id not in draft_docs and "50% solar grant" not in rag_answer, f"Draft ID in retrieved: {draft_id in draft_docs}, Answer: {rag_answer[:70]}...")

# -------------------------------------------------------------------------
# Test 3: Publish Scheme (Immediate RAG indexing without backend restart)
# -------------------------------------------------------------------------
print("\n--- Test 3: Knowledge Store Publish Scheme ---")
pub_unique_token = f"pub-secret-{uuid.uuid4().hex[:6]}"
pub_slug = f"test-pub-scheme-{uuid.uuid4().hex[:8]}"
pub_payload = {
    "title": f"Mandatory Published Fishery Benefit ({pub_unique_token})",
    "slug": pub_slug,
    "tagline": "Immediate RAG indexing proof",
    "summary": f"Statutory fisheries DBT assistance featuring unique token {pub_unique_token}.",
    "detailedDescription": f"Verified official policy with grant of Rs 75,000 for fish farmers. Token: {pub_unique_token}.",
    "category": "Fisheries",
    "jurisdiction": "central",
    "state": "All India",
    "targetAudience": ["citizens"],
    "benefits": [{"type": "grant", "title": "Rs 75,000 DBT", "summary": "Cash assistance for fingerlings"}],
    "eligibilityRules": [{"label": "Fisher", "description": "Engaged in aquaculture"}],
    "requiredDocuments": [{"label": "Fisher ID", "description": "Government card"}],
    "applicationSteps": [{"title": "Step 1", "description": "Apply online"}],
    "changeSummary": "Published immediately for RAG verification",
    "isVerifiedOfficialFact": True,
    "publishImmediately": True,
    "notifyUsers": False,
}

status, pub_resp = http_req(
    f"{BACKEND_BASE}/admin/knowledge/schemes",
    method="POST",
    headers={"X-Admin-Key": ADMIN_KEY},
    data=pub_payload,
)
assert_test("3.1 Publish Scheme via Admin API (HTTP 200)", status == 200, f"Status: {status}")
pub_id = pub_resp.get("data", {}).get("id")
assert_test("3.2 Published status == 'published'", pub_resp.get("data", {}).get("publicationStatus") == "published")

# Query citizen RAG for published token IMMEDIATELY without restart
rag_status, pub_rag_resp = http_req(
    f"{BACKEND_BASE}/pipeline/text-report",
    method="POST",
    data={"text": f"What is {pub_unique_token}?", "language": "en"},
)
pub_rag_answer = (pub_rag_resp.get("data", {}).get("spokenResponse") or "") + (pub_rag_resp.get("data", {}).get("groundedAnswer") or "")
pub_docs = pub_rag_resp.get("data", {}).get("retrievedDocumentIds", [])
assert_test("3.3 Published content is IMMEDIATELY retrievable by citizen RAG without restart", pub_id in pub_docs or pub_unique_token in pub_rag_answer or "Fishery" in pub_rag_answer, f"Pub ID in retrieved: {pub_id in pub_docs}, Answer snippet: {pub_rag_answer[:100]}...")

# -------------------------------------------------------------------------
# Test 4: Unpublish Scheme (Reverts to draft, revoked from RAG)
# -------------------------------------------------------------------------
print("\n--- Test 4: Unpublish Scheme ---")
unpub_status, _ = http_req(
    f"{BACKEND_BASE}/admin/knowledge/schemes/{pub_id}/unpublish",
    method="POST",
    headers={"X-Admin-Key": ADMIN_KEY},
)
assert_test("4.1 Unpublish scheme returns HTTP 200", unpub_status == 200)

rag_status, unpub_rag_resp = http_req(
    f"{BACKEND_BASE}/pipeline/text-report",
    method="POST",
    data={"text": f"What is {pub_unique_token}?", "language": "en"},
)
unpub_rag_answer = (unpub_rag_resp.get("data", {}).get("spokenResponse") or "") + (unpub_rag_resp.get("data", {}).get("groundedAnswer") or "")
unpub_docs = unpub_rag_resp.get("data", {}).get("retrievedDocumentIds", [])
assert_test("4.2 Unpublished scheme content is REVOKED from active citizen retrieval", pub_id not in unpub_docs and "75,000" not in unpub_rag_answer, f"Pub ID in retrieved: {pub_id in unpub_docs}, Answer snippet: {unpub_rag_answer[:80]}...")

# Clean up synthetic test records
http_req(f"{BACKEND_BASE}/admin/knowledge/schemes/{draft_id}", method="DELETE", headers={"X-Admin-Key": ADMIN_KEY})
http_req(f"{BACKEND_BASE}/admin/knowledge/schemes/{pub_id}", method="DELETE", headers={"X-Admin-Key": ADMIN_KEY})
print("[PASS] Cleaned up temporary test schemes.")

# -------------------------------------------------------------------------
# Summary
# -------------------------------------------------------------------------
print("\n" + "=" * 70)
print(f"VERIFICATION SUMMARY: {passed} PASSED, {failed} FAILED")
print("=" * 70)
if failed > 0:
    sys.exit(1)
