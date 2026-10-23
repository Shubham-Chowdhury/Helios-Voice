"""End-to-End Acceptance Validation for Helios-Voice Own Knowledge Website.
Validates the complete 10-step sequence requested by the lead requirements against http://127.0.0.1:8000.
"""

import json
import sqlite3
import sys
import urllib.error
import urllib.request
from datetime import UTC, datetime

if sys.stdout.encoding.lower() != "utf-8":
    sys.stdout.reconfigure(encoding="utf-8")

import os

BASE_URL = "http://127.0.0.1:8000/api/v1"
ADMIN_KEY = "helios_adm_secret_9f8b4c2e1d7a3560_prod_local"


def get_db_path() -> str:
    if os.path.exists("helios_dev.db"):
        return "helios_dev.db"
    if os.path.exists("backend/helios_dev.db"):
        return "backend/helios_dev.db"
    return "helios_dev.db"


def make_request(path: str, method: str = "GET", data: dict | None = None, headers: dict | None = None):
    url = f"{BASE_URL}{path}"
    req_headers = {"Content-Type": "application/json"}
    if headers:
        req_headers.update(headers)

    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body, headers=req_headers, method=method)

    try:
        with urllib.request.urlopen(req) as resp:
            status_code = resp.status
            content = resp.read().decode("utf-8")
            return status_code, json.loads(content) if content else {}
    except urllib.error.HTTPError as err:
        content = err.read().decode("utf-8")
        try:
            parsed = json.loads(content)
        except (json.JSONDecodeError, TypeError):
            parsed = {"raw": content}
        return err.code, parsed


def main():
    print("=" * 70)
    print("HELIOS-VOICE: OUR OWN WEBSITE AS THE SOLE RAG KNOWLEDGE SOURCE")
    print("Acceptance Test Suite against live backend at http://127.0.0.1:8000")
    print("=" * 70)

    # Health check
    code, health = make_request("/health/ready")
    assert code == 200, f"Backend readiness failed: {code}"
    print(f"[*] Backend Health Readiness: PASS (status={health['data']['status']})")

    # Step 1: Open Knowledge Dashboard / Auth Enforcement
    print("\n--- Step 1: Access Knowledge Admin & Enforce Authorization ---")
    code_no_hdr, _ = make_request("/admin/knowledge/schemes")
    assert code_no_hdr in (403, 422), f"Expected 403/422 without header, got {code_no_hdr}"
    print(f"[1.1] Unauthorized GET without key rejected: HTTP {code_no_hdr}")

    code_bad_hdr, _ = make_request("/admin/knowledge/schemes", headers={"X-Admin-Key": "invalid-secret"})
    assert code_bad_hdr == 403, f"Expected 403 for bad key, got {code_bad_hdr}"
    print("[1.2] Forbidden GET with invalid key rejected: HTTP 403")

    code_auth, res_auth = make_request("/admin/knowledge/schemes", headers={"X-Admin-Key": ADMIN_KEY})
    assert code_auth == 200 and res_auth["success"] is True
    print(f"[1.3] Authorized GET with admin key accepted: HTTP 200 ({len(res_auth['data'])} schemes in our store)")

    # Step 2: Create a clearly labeled test scheme as DRAFT
    print("\n--- Step 2 & 3: Save Draft Scheme & Verify Citizen RAG CANNOT Retrieve It ---")
    test_slug = "test-own-knowledge-scheme-2026"
    draft_secret_token = f"TOKEN_DRAFT_SECRET_{int(datetime.now(UTC).timestamp())}"

    # Clean prior run if any
    con = sqlite3.connect(get_db_path())
    cur = con.cursor()
    cur.execute("DELETE FROM schemes WHERE id = ?", (test_slug,))
    cur.execute("DELETE FROM rag_documents WHERE id = ?", (f"ragdoc-scheme-{test_slug}",))
    cur.execute("DELETE FROM rag_chunks WHERE document_id = ?", (f"ragdoc-scheme-{test_slug}",))
    con.commit()
    con.close()

    draft_payload = {
        "title": "Test Own Website Welfare Policy (Confidential Draft)",
        "slug": test_slug,
        "tagline": "Verification of draft exclusion from citizen RAG",
        "summary": f"This is an unapproved policy draft containing {draft_secret_token}.",
        "detailedDescription": (
            f"Detailed policy specifications under internal draft review: {draft_secret_token}. "
            "Grants up to ₹8,000 for verified organic farming equipment."
        ),
        "category": "agriculture",
        "jurisdiction": "central",
        "state": "All India",
        "targetAudience": ["farmers"],
        "benefits": [
            {
                "type": "equipment_grant",
                "title": "Organic Farm Grant",
                "summary": f"Direct assistance under {draft_secret_token}",
            }
        ],
        "eligibilityRules": [
            {
                "field": "occupation",
                "label": "Occupation Criteria",
                "description": "Must be an active cultivator or farmer",
            },
            {
                "field": "income",
                "label": "Income Limit",
                "description": "Annual household income below ₹2,00,000",
            },
        ],
        "requiredDocuments": [
            {
                "label": "Kisan Credit Card / Land Record",
                "description": "Official ownership proof",
            }
        ],
        "applicationSteps": [
            {
                "title": "Direct Application",
                "description": "Submit via our own website knowledge admin",
            }
        ],
        "officialSourceUrl": "https://india.gov.in/citation-only",
        "departmentAuthority": "Ministry of Agriculture (Administrator Maintained)",
        "changeSummary": "Initial draft policy creation",
        "isVerifiedOfficialFact": False,
        "publishImmediately": False,  # SAVE AS DRAFT
        "notifyUsers": False,
    }

    create_code, create_res = make_request(
        "/admin/knowledge/schemes",
        method="POST",
        data=draft_payload,
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    assert create_code == 200, f"Create draft failed: {create_code} {create_res}"
    assert create_res["data"]["publicationStatus"] == "draft", "Status must be 'draft'"
    print(f"[2.1] Test scheme saved as DRAFT in SQLite: HTTP {create_code} (Status: draft)")

    # Step 3: Verify citizen RAG and citizen discovery CANNOT find the draft!
    # A. Citizen schemes search
    cit_search_code, cit_search_res = make_request(f"/schemes/search?q={draft_secret_token}")
    assert cit_search_code == 200
    assert len(cit_search_res["data"]) == 0, "Draft scheme must NOT appear in citizen search!"
    print("[3.1] Citizen discovery search for draft token: 0 records returned (Excluded from public discovery)")

    # B. Citizen slug detail lookup
    cit_slug_code, _ = make_request(f"/schemes/slug/{test_slug}")
    assert cit_slug_code == 404, f"Expected 404 for draft scheme slug lookup, got {cit_slug_code}"
    print("[3.2] Citizen lookup of draft slug returned HTTP 404 Not Found")

    # C. Citizen RAG search
    rag_draft_code, rag_draft_res = make_request(
        "/admin/knowledge/preview-rag",
        method="POST",
        data={"query": f"What is the policy grant {draft_secret_token}?"},
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    assert rag_draft_code == 200
    chunks_draft = rag_draft_res["data"].get("chunks", [])
    has_draft_chunk = any(draft_secret_token in c.get("text", "") for c in chunks_draft)
    assert not has_draft_chunk, "Draft scheme chunks must NOT be retrievable by RAG!"
    print(f"[3.3] Citizen RAG retrieval confirmed: Draft token '{draft_secret_token}' excluded from RAG vectors.")

    # Step 4: Publish the scheme
    print("\n--- Step 4: Publish the Scheme on Our Website ---")
    pub_code, pub_res = make_request(
        f"/admin/knowledge/schemes/{test_slug}/publish",
        method="POST",
        data={},
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    assert pub_code == 200, f"Publish failed: {pub_code} {pub_res}"
    assert pub_res["data"]["publicationStatus"] == "published", "Status must be 'published'"
    print(f"[4.1] Scheme published to our website knowledge store: HTTP {pub_code} (Version: {pub_res['data']['version']})")

    # Step 5: Immediately query RAG and verify it returns new content without restart
    print("\n--- Step 5: Immediate RAG Retrieval Without Backend Restart ---")
    rag_pub_code, rag_pub_res = make_request(
        "/admin/knowledge/preview-rag",
        method="POST",
        data={"query": f"What is the grant amount for {draft_secret_token}?"},
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    assert rag_pub_code == 200, f"RAG query failed: {rag_pub_code} {rag_pub_res}"
    chunks_pub = rag_pub_res["data"].get("chunks", [])
    matched_pub_chunk = any(draft_secret_token in c.get("text", "") for c in chunks_pub)
    assert matched_pub_chunk, f"Published content with {draft_secret_token} must be immediately retrievable!"
    print("[5.1] Instant RAG retrieval confirmed without backend restart!")
    print(f"      Top chunk: {chunks_pub[0]['schemeTitle']} (RRF Score: {chunks_pub[0]['rrfScore']})")
    print(f"      Synthesized answer: {rag_pub_res['data']['synthesizedAnswer'][:120]}...")

    # Step 6: Verify opted-in test user receives exactly one notification
    print("\n--- Step 6: Notification Workflow for Opted-in Citizen ---")
    test_user_id = "test-citizen-acceptance-user-01"
    now_iso = datetime.now(UTC).isoformat()
    con = sqlite3.connect(get_db_path())
    cur = con.cursor()
    cur.execute(
        """
        INSERT OR REPLACE INTO user_profiles (
            user_id, display_name, phone_masked, preferred_language,
            demographics, notification_preferences, consent,
            is_synthetic_demo_profile, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            test_user_id,
            "सुरेश पटेल",
            "+91 97*** *4321",
            "hi",
            json.dumps({"state": "All India", "occupation": "farmer", "income": 150000}),
            json.dumps({"allowSchemeUpdates": True, "voiceDelivery": True}),
            json.dumps({"agreed": True, "version": "1.0"}),
            True,
            now_iso,
            now_iso,
        ),
    )
    cur.execute("DELETE FROM signal_notifications WHERE user_id = ?", (test_user_id,))
    con.commit()
    con.close()

    # Citizen enrolls in tracking for this published scheme
    created_scheme_id = create_res["data"]["id"]
    track_code, track_res = make_request(
        "/track/applications",
        method="POST",
        data={"userId": test_user_id, "schemeId": created_scheme_id, "status": "demo_registered"},
        headers={"X-User-Id": test_user_id},
    )
    assert track_code == 200, f"Tracking enrollment failed: {track_code}"

    # Admin publishes an update with changeSummary and notifyUsers=True
    update_payload = dict(draft_payload)
    update_payload["changeSummary"] = "कृषि उपकरण अनुदान में ₹8000 की नई सहायता स्वीकृत की गई है"
    update_payload["publishImmediately"] = True
    update_payload["notifyUsers"] = True

    upd_code, _upd_res = make_request(
        f"/admin/knowledge/schemes/{test_slug}",
        method="PUT",
        data=update_payload,
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    assert upd_code == 200, f"Update scheme failed: {upd_code}"

    # Query signals notifications for this user
    sig_code, sig_res = make_request(
        f"/signals?user_id={test_user_id}",
        headers={"X-User-Id": test_user_id},
    )
    assert sig_code == 200
    notifications = sig_res.get("data", [])
    relevant_notifs = [
        n for n in notifications
        if created_scheme_id in (n.get("relatedSchemeId") or n.get("related_scheme_id") or "")
        or test_slug in (n.get("actionTargetUri") or "")
    ]

    assert len(relevant_notifs) == 1, f"Expected exactly 1 notification, got {len(relevant_notifs)}"
    notif = relevant_notifs[0]
    print(f"[6.1] Opted-in citizen received exactly {len(relevant_notifs)} notification.")

    # Step 7: Playable Hindi Voice Announcement
    print("\n--- Step 7: Verify Compact Title and Playable Hindi Voice Message ---")
    title = notif.get("title", "")
    message = notif.get("message", "")
    print(f"[7.1] Compact Heading: {title}")
    print(f"[7.2] Playable Hindi Audio Message: {message}")
    assert "Update:" in title or "योजना:" in title, "Notification heading must be descriptive: 'Tracked Scheme Update: [योजना नाम]'"
    assert "₹8000" in message or "अनुदान" in message, "Hindi voice announcement must reflect change summary."

    # Step 8: Idempotency (Repeat publication/retry does NOT duplicate)
    print("\n--- Step 8: Idempotent Notification Emission ---")
    make_request(
        f"/admin/knowledge/schemes/{test_slug}",
        method="PUT",
        data=update_payload,
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    _sig_code2, sig_res2 = make_request(f"/signals?user_id={test_user_id}")
    relevant_notifs2 = [
        n for n in sig_res2.get("data", [])
        if test_slug in (n.get("relatedSchemeId") or n.get("related_scheme_id") or "")
    ]
    assert len(relevant_notifs2) == 1, "Duplicate notifications must NOT be created on retry!"
    print(f"[8.1] Idempotency confirmed: repeated update resulted in exactly {len(relevant_notifs2)} notification.")

    # Step 9: Verify Zero Government Websites Contacted
    print("\n--- Step 9: Verify Complete External Network Isolation ---")
    integ_code, integ_res = make_request(
        "/admin/knowledge/repository/integrity",
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    assert integ_code == 200, f"Integrity check failed: {integ_code}"
    integ_data = integ_res["data"]
    assert integ_data["externalNetworkIsolationVerified"] is True
    print("[9.1] Knowledge Store Isolation Report:")
    print(f"      - Storage Provider: {integ_data['storageProvider']}")
    print(f"      - Total Schemes: {integ_data['totalSchemesCount']} (Published: {integ_data['publishedSchemesCount']}, Drafts: {integ_data['draftSchemesCount']})")
    print(f"      - Active SQLite RAG Chunks: {integ_data['activeRAGChunksCount']}")
    print(f"      - Network Isolation Verified: {integ_data['externalNetworkIsolationVerified']} (Zero external calls)")

    # Step 10: Confirm Deterministic Eligibility Engine Uses Published Structured Rules
    print("\n--- Step 10: Confirm Deterministic Eligibility Engine Uses Published Rules ---")
    # Evaluate citizen demographics against published scheme rules
    eval_code, eval_res = make_request(
        f"/matching/evaluate/{test_slug}",
        method="POST",
        data={
            "demographics": {
                "state": "Uttar Pradesh",
                "occupation": "farmer",
                "income": 150000,
            }
        },
    )
    assert eval_code == 200, f"Eligibility evaluation failed: {eval_code} {eval_res}"
    eval_data = eval_res["data"]
    print(f"[10.1] Deterministic Evaluation Result: {eval_data.get('overallStatus')}")
    print(f"       Rules Evaluated: {len(eval_data.get('ruleEvaluations', []))}")
    for r in eval_data.get("ruleEvaluations", []):
        print(f"       - Rule: {r.get('ruleLabel')} -> Status: {r.get('status')}")

    # Now unpublish the scheme and verify deterministic engine rejects evaluation
    unpub_code, _ = make_request(
        f"/admin/knowledge/schemes/{test_slug}/unpublish",
        method="POST",
        data={},
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    assert unpub_code == 200
    eval_unpub_code, _ = make_request(
        f"/matching/evaluate/{test_slug}",
        method="POST",
        data={
            "demographics": {
                "state": "Uttar Pradesh",
                "occupation": "farmer",
                "income": 150000,
            }
        },
    )
    assert eval_unpub_code == 404, f"Expected 404 for unpublished scheme evaluation, got {eval_unpub_code}"
    print("[10.2] Unpublished scheme evaluation rejected: HTTP 404 (Rules engine restricted to published schemes)")

    # Clean up test records
    con = sqlite3.connect(get_db_path())
    cur = con.cursor()
    cur.execute("DELETE FROM schemes WHERE id = ?", (test_slug,))
    cur.execute("DELETE FROM rag_documents WHERE id = ?", (f"ragdoc-scheme-{test_slug}",))
    cur.execute("DELETE FROM rag_chunks WHERE document_id = ?", (f"ragdoc-scheme-{test_slug}",))
    cur.execute("DELETE FROM user_profiles WHERE user_id = ?", (test_user_id,))
    cur.execute("DELETE FROM signal_notifications WHERE user_id = ?", (test_user_id,))
    con.commit()
    canonical_count = cur.execute("SELECT count(id) FROM schemes WHERE publication_status = 'published'").fetchone()[0]
    con.close()
    print(f"\n[*] Cleaned test records. Canonical schemes preserved: {canonical_count}")

    print("\n" + "=" * 70)
    print("ALL 10 ACCEPTANCE CRITERIA VALIDATED SUCCESSFULLY ON OUR OWN KNOWLEDGE WEBSITE!")
    print("=" * 70)


if __name__ == "__main__":
    main()
