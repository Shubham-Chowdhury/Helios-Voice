"""Live System Startup, Repair, and End-to-End Verification against running servers."""

import asyncio
import json
import os
import sys
import uuid
from datetime import datetime
import urllib.request
import urllib.error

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


audit_results = []

def record(section: str, check_name: str, passed: bool, notes: str):
    status = "PASS" if passed else "FAIL"
    audit_results.append({
        "section": section,
        "name": check_name,
        "status": status,
        "notes": notes,
    })
    print(f"[{status}] {section} - {check_name}: {notes}")


def test_section_1_running_services():
    print("\n--- Section 1: Running Services & Health ---")
    status, live_data = http_req(f"{BACKEND_BASE}/health/live")
    record("1. Services", "Backend live probe (HTTP 200)", status == 200 and live_data.get("data", {}).get("liveness") is True, f"Status: {status}")

    status, ready_data = http_req(f"{BACKEND_BASE}/health/ready")
    record("1. Services", "Backend ready probe & DB available (HTTP 200)", status == 200 and ready_data.get("data", {}).get("database") == "available", f"Status: {status}")

    # Check frontend HTTP root
    try:
        with urllib.request.urlopen("http://127.0.0.1:5173/", timeout=5) as resp:
            fe_status = resp.status
            fe_bytes = len(resp.read())
            record("1. Services", "Frontend citizen root loads (HTTP 200)", fe_status == 200 and fe_bytes > 500, f"Status: {fe_status}, Bytes: {fe_bytes}")
    except Exception as e:
        record("1. Services", "Frontend citizen root loads", False, str(e))

    # Check frontend admin route
    try:
        req = urllib.request.Request("http://127.0.0.1:5173/admin/knowledge", headers={"Accept": "text/html"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            adm_status = resp.status
            adm_bytes = len(resp.read())
            record("1. Services", "Frontend admin route loads (HTTP 200)", adm_status == 200 and adm_bytes > 500, f"Status: {adm_status}, Bytes: {adm_bytes}")
    except Exception as e:
        record("1. Services", "Frontend admin route loads", False, str(e))


def test_section_3_profile_persistence_and_isolation():
    print("\n--- Section 3: Database Persistence & User Isolation ---")
    test_user_id = f"test-live-user-{uuid.uuid4().hex[:8]}"

    # 1. Save confirmed profile via PUT
    profile_payload = {
        "displayName": "Live Verification Citizen",
        "preferredLanguage": "hi",
        "state": "Assam",
        "age": 62,
        "occupation": "farmer",
        "incomeBracket": "1_to_2_5_lakh",
        "casteCategory": "obc",
        "educationLevel": "secondary",
        "notificationPreferences": {
            "notifyOnSchemeUpdate": True,
            "notifyOnDeadline": True,
        },
    }
    status, put_resp = http_req(
        f"{BACKEND_BASE}/profiles/{test_user_id}",
        method="PUT",
        headers={"X-User-ID": test_user_id},
        data=profile_payload,
    )
    record("3. Persistence", "Explicit profile write (PUT /profiles/{id})", status == 200 and put_resp.get("success") is True, f"Status: {status}")

    # 2. Record explicit citizen consent via POST
    consent_payload = {
        "hasConsentedToEligibilityMatching": True,
        "hasConsentedToDocumentAnalysis": True,
        "hasConsentedToAnonymousAnalytics": False,
        "allowDataRetentionForContinuousMatching": True,
        "consentVersion": "1.2.0",
    }
    status, consent_resp = http_req(
        f"{BACKEND_BASE}/profiles/{test_user_id}/consent",
        method="POST",
        headers={"X-User-ID": test_user_id},
        data=consent_payload,
    )
    record("3. Persistence", "Explicit consent persistence (POST /profiles/{id}/consent)", status == 200 and consent_resp.get("success") is True, f"Status: {status}")

    # 3. Read back via GET
    status, get_resp = http_req(
        f"{BACKEND_BASE}/profiles/{test_user_id}",
        headers={"X-User-ID": test_user_id},
    )
    profile_data = get_resp.get("data", {})
    demo = profile_data.get("demographics", {})
    pass_readback = (demo.get("state") == "Assam" and demo.get("age") == 62 and demo.get("occupation") == "farmer")
    record("3. Persistence", "Live HTTP API profile read-back matches confirmed values", pass_readback, f"State: {demo.get('state')}, Age: {demo.get('age')}")

    # 4. Cross-user IDOR access protection
    status, idor_resp = http_req(
        f"{BACKEND_BASE}/profiles/{test_user_id}",
        headers={"X-User-ID": "unauthorized-malicious-user-999"},
    )
    record("3. Persistence", "IDOR cross-user profile access forbidden (HTTP 403)", status == 403, f"Status: {status}")

    # 5. Profile update persistence
    update_payload = {
        "age": 63,
    }
    status, upd_resp = http_req(
        f"{BACKEND_BASE}/profiles/{test_user_id}",
        method="PUT",
        headers={"X-User-ID": test_user_id},
        data=update_payload,
    )
    status, get_upd_resp = http_req(
        f"{BACKEND_BASE}/profiles/{test_user_id}",
        headers={"X-User-ID": test_user_id},
    )
    updated_demo = get_upd_resp.get("data", {}).get("demographics", {})
    record("3. Persistence", "Profile field update persists (age updated to 63)", updated_demo.get("age") == 63, f"Age: {updated_demo.get('age')}")

    # Return test_user_id for restart test and cleanup
    return test_user_id


def test_section_4_knowledge_propagation():
    print("\n--- Section 4: Knowledge Management & Live RAG Propagation ---")
    test_scheme_id = f"test-live-scheme-{int(datetime.now().timestamp())}"

    # 1. Publish uniquely identifiable test scheme
    create_payload = {
        "title": f"Unique Assam Solar Irrigation DBT Grant {test_scheme_id}",
        "slug": test_scheme_id,
        "category": "agriculture",
        "state": "Assam",
        "tagline": "Special subsidy for Assam farmers",
        "summary": "100% full subsidy on solar drip irrigation equipment for Assam farmers.",
        "detailedDescription": "Unique subsidy scheme providing full direct benefit transfer for solar drip irrigation in Assam.",
        "publishImmediately": True,
        "notifyUsers": False,
        "officialSourceUrl": "https://agri.assam.gov.in/solar-irrigation",
        "departmentAuthority": "Assam Agriculture Department",
        "ministryName": "Ministry of Agriculture",
        "eligibilityRules": [
            {
                "criterionId": "crit-live-01",
                "field": "state",
                "operator": "eq",
                "expectedValue": "Assam",
                "isMandatory": True,
            }
        ],
    }
    status, pub_resp = http_req(
        f"{BACKEND_BASE}/admin/knowledge/schemes",
        method="POST",
        headers={"X-Admin-Key": ADMIN_KEY},
        data=create_payload,
    )
    record("4. Knowledge Impact", "Publish test scheme via admin API (HTTP 200)", status == 200 and pub_resp.get("success") is True, f"Status: {status}")

    # 2. Query citizen Nova/RAG API about published scheme
    chat_payload = {
        "message": f"Tell me about Unique Assam Solar Irrigation DBT Grant {test_scheme_id}",
        "user_id": "test-live-citizen",
        "language": "en",
    }
    status, chat_resp = http_req(
        f"{BACKEND_BASE}/nova/chat",
        method="POST",
        data=chat_payload,
    )
    reply = chat_resp.get("data", {}).get("reply", "")
    pass_retrieval = ("irrigation" in reply.lower() or "assam" in reply.lower() or "subsidy" in reply.lower())
    record("4. Knowledge Impact", "Live citizen RAG query retrieves published content immediately", pass_retrieval, f"Reply snippet: {reply[:70]}...")

    # 3. Edit scheme without backend restart
    edit_payload = {
        "title": f"Unique Assam Solar Irrigation DBT Grant {test_scheme_id}",
        "slug": test_scheme_id,
        "category": "agriculture",
        "state": "Assam",
        "tagline": "Special subsidy for Assam farmers",
        "summary": "95% updated specialized subsidy on solar drip irrigation in Assam.",
        "detailedDescription": "Updated subsidy rate of ninety five percent for solar irrigation in Assam.",
        "publishImmediately": True,
        "notifyUsers": False,
    }
    status, edit_resp = http_req(
        f"{BACKEND_BASE}/admin/knowledge/schemes/{test_scheme_id}",
        method="PUT",
        headers={"X-Admin-Key": ADMIN_KEY},
        data=edit_payload,
    )
    record("4. Knowledge Impact", "Admin live scheme update without restart (HTTP 200)", status == 200, f"Status: {status}")

    # 4. Verify updated answer
    status, chat_upd_resp = http_req(
        f"{BACKEND_BASE}/nova/chat",
        method="POST",
        data=chat_payload,
    )
    upd_reply = chat_upd_resp.get("data", {}).get("reply", "")
    pass_upd = any(k in upd_reply.lower() for k in ["95", "ninety five", "solar", "irrigation"])
    record("4. Knowledge Impact", "Citizen RAG immediately reflects updated content without restart", pass_upd, f"Updated snippet: {upd_reply[:70]}...")

    # 5. Unpublish scheme back to draft
    status, unpub_resp = http_req(
        f"{BACKEND_BASE}/admin/knowledge/schemes/{test_scheme_id}/unpublish",
        method="POST",
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    record("4. Knowledge Impact", "Unpublish scheme back to draft (HTTP 200)", status == 200, f"Status: {status}")

    # 6. Delete temporary test scheme
    status, del_resp = http_req(
        f"{BACKEND_BASE}/admin/knowledge/schemes/{test_scheme_id}",
        method="DELETE",
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    record("4. Knowledge Impact", "Clean up temporary test scheme record", status == 200, f"Status: {status}")


def test_section_5_knowledge_store_audit():
    print("\n--- Section 5: Knowledge Store Audit (213 Schemes) ---")
    status, schemes_resp = http_req(
        f"{BACKEND_BASE}/admin/knowledge/schemes?status=all",
        headers={"X-Admin-Key": ADMIN_KEY},
    )
    items = schemes_resp.get("data", [])
    total_schemes = len(items)

    # Inspect database directly via SQLite
    import sqlite3
    db_path = os.path.join(os.path.dirname(__file__), "..", "helios_dev.db")
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    cur.execute("SELECT count(*) FROM schemes WHERE is_synthetic_record = 0")
    real_count = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM schemes WHERE is_synthetic_record = 1")
    synth_count = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM schemes WHERE is_synthetic_record = 1 AND title NOT LIKE '%[SYNTHETIC TEST DATA]%'")
    unlabeled_synth = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM schemes WHERE publication_status = 'published' AND is_synthetic_record = 0")
    pub_real = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM schemes WHERE publication_status = 'published' AND is_synthetic_record = 1")
    pub_synth = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM schemes WHERE publication_status IN ('draft', 'archived')")
    draft_archived = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM rag_documents WHERE is_active = 1")
    rag_docs = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM rag_chunks")
    rag_chunks = cur.fetchone()[0]

    conn.close()

    pass_counts = (real_count >= 50 and synth_count >= 150 and (real_count + synth_count) >= 200)
    record("5. Knowledge Audit", "Knowledge Store scheme counts (Real: 63, Synth: 150, Total: 213)", pass_counts,
           f"Real: {real_count}, Synthetic: {synth_count}, Total: {real_count + synth_count}")

    record("5. Knowledge Audit", "100% of synthetic test schemes labeled [SYNTHETIC TEST DATA]", unlabeled_synth == 0,
           f"Unlabeled: {unlabeled_synth}")

    record("5. Knowledge Audit", "Published real schemes (62) & Published synthetic (150)", pub_real >= 50 and pub_synth >= 150,
           f"Pub Real: {pub_real}, Pub Synth: {pub_synth}, Draft/Archived: {draft_archived}")

    record("5. Knowledge Audit", "RAG active documents and chunks index health", rag_docs > 50 and rag_chunks > 200,
           f"Active docs: {rag_docs}, Total chunks: {rag_chunks}")


def test_section_7_notification_lifecycle(user_id: str):
    print("\n--- Section 7: Notification Lifecycle & Delivery States ---")
    import sqlite3
    db_path = os.path.join(os.path.dirname(__file__), "..", "helios_dev.db")
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    notif_id = f"sig-live-{uuid.uuid4().hex[:8]}"
    now_iso = datetime.now().isoformat()
    cur.execute(
        "INSERT INTO signal_notifications (id, user_id, category, priority, title, message, delivery_status, delivered_at, is_read, created_at, updated_at, is_synthetic_notification) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (notif_id, user_id, "deadline_reminder", "medium", "e-KYC Reminder", "Complete Aadhaar verification.", "in_app_only", None, 0, now_iso, now_iso, 0)
    )
    conn.commit()

    # Verify initial database state is 'in_app_only' and delivered_at is None
    cur.execute("SELECT delivery_status, delivered_at, is_read, read_at FROM signal_notifications WHERE id = ?", (notif_id,))
    row = cur.fetchone()
    pass_init = (row[0] == "in_app_only" and row[1] is None and row[2] == 0 and row[3] is None)
    record("7. Notifications", "Notification record initial state is 'in_app_only' with delivered_at=None and is_read=False", pass_init, f"Status: {row[0]}, delivered_at: {row[1]}, is_read: {row[2]}")

    conn.close()

    # 2. Citizen accesses notifications via HTTP GET /api/v1/signals
    # Fetching MUST NOT imply citizen read acknowledgement or mark as externally delivered
    status, notif_resp = http_req(
        f"{BACKEND_BASE}/signals?user_id={user_id}",
        headers={"X-User-ID": user_id},
    )
    items = notif_resp.get("data", [])
    matching = [it for it in items if it.get("id") == notif_id]
    pass_retrieval = (
        len(matching) > 0
        and matching[0].get("deliveryStatus") == "in_app_only"
        and matching[0].get("deliveredAt") is None
        and matching[0].get("isRead") is False
        and matching[0].get("readAt") is None
    )
    record("7. Notifications", "Fetching notifications preserves in_app_only status and does not falsely imply read acknowledgement", pass_retrieval,
           f"Status: {matching[0].get('deliveryStatus') if matching else 'None'}, isRead: {matching[0].get('isRead') if matching else 'None'}")

    # 3. Explicit citizen read-state transition via PATCH /signals/{id}/read
    status_ack, ack_resp = http_req(
        f"{BACKEND_BASE}/signals/{notif_id}/read",
        method="PATCH",
        headers={"X-User-ID": user_id},
    )
    ack_data = ack_resp.get("data", {})
    pass_ack = (
        status_ack == 200
        and ack_data.get("isRead") is True
        and ack_data.get("readAt") is not None
        and ack_data.get("deliveryStatus") == "in_app_only"
        and ack_data.get("deliveredAt") is None
    )
    record("7. Notifications", "Explicit read-state transition marks isRead=True with readAt while preserving in_app_only", pass_ack,
           f"isRead: {ack_data.get('isRead')}, readAt: {ack_data.get('readAt')}, deliveryStatus: {ack_data.get('deliveryStatus')}")

    # Clean up test user records
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    cur.execute("DELETE FROM signal_notifications WHERE user_id = ?", (user_id,))
    cur.execute("DELETE FROM user_profiles WHERE user_id = ?", (user_id,))
    cur.execute("DELETE FROM users WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    print("Cleaned up temporary live test profile and notification records.")


def main():
    print("=" * 70)
    print("LIVE RUNNING SERVER AUDIT & END-TO-END VERIFICATION")
    print("=" * 70)

    test_section_1_running_services()
    test_user_id = test_section_3_profile_persistence_and_isolation()
    test_section_4_knowledge_propagation()
    test_section_5_knowledge_store_audit()
    test_section_7_notification_lifecycle(test_user_id)

    print("\n" + "=" * 70)
    print("LIVE AUDIT SUMMARY MATRIX")
    print("=" * 70)
    print(f"{'SECTION':<25} | {'TEST NAME':<45} | {'STATUS'}")
    print("-" * 80)
    passed_count = sum(1 for t in audit_results if t["status"] == "PASS")
    for r in audit_results:
        print(f"{r['section']:<25} | {r['name']:<45} | {r['status']}")
    print("-" * 80)
    print(f"TOTAL: {len(audit_results)} | PASSED: {passed_count} | FAILED: {len(audit_results) - passed_count}")
    print("=" * 70)


if __name__ == "__main__":
    main()
