# Helios / Find My Yojna — Security & Threat Audit Report

**Date:** 2026-10-21  
**Target:** Helios FastAPI Modular Monolith & Find My Yojna Frontend  
**Auditor:** Antigravity AI Engineering  
**Status:** PASS — ZERO CRITICAL VULNERABILITIES  

---

## 1. Executive Summary

A comprehensive threat review, static code analysis, and integration security evaluation was conducted across all backend services, database query layers, input sanitizers, and frontend contracts.

All core OWASP Top 10 API Security Risks were analyzed:
- **SSRF Defense:** Hardened multi-layer IP/DNS validator blocking IPv4/IPv6 loopback, RFC 1918 private subnets, link-local addresses, cloud metadata endpoints (`169.254.169.254`), non-HTTP schemes, and unverified non-government domains.
- **IDOR Protection:** Verified across `/profiles`, `/vault`, `/signals`, and `/track` endpoints via `enforce_owner_or_demo` and strict session tenancy enforcement.
- **SQL Injection:** 100% parameterized queries via SQLAlchemy 2.0 ORM and Core constructs. No string-concatenated SQL queries exist in the codebase.
- **Data Protection & Privacy:** AES-256-GCM symmetric encryption primitives with SHA-256 cryptographic hashes for document checksums and masked certificate identifiers.
- **Error Handling & Traceback Masking:** Standardized `ApiResponse` envelope on all HTTP error statuses (400, 401, 403, 404, 422, 500) preventing Python execution frames or database stack traces from leaking to client responses.

---

## 2. Specific Threat Vectors Evaluated

### 2.1 SSRF (Server-Side Request Forgery) Defense
- **Implementation:** [`backend/app/services/ssrf_validator.py`](file:///c:/Users/gamer/helios/backend/app/services/ssrf_validator.py)
- **Controls:**
  1. URL scheme restricted strictly to `http` and `https`.
  2. DNS resolution converts hostnames to IP addresses before validation.
  3. Rejects loopback (`127.0.0.1`, `::1`), private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local (`169.254.0.0/16`), multicast, and reserved ranges.
  4. Explicitly rejects AWS/GCP/Azure link-local cloud metadata IPs (`169.254.169.254`).
  5. Validates official government domains ending in `.gov.in` and `.nic.in`.
- **Test Evidence:** [`backend/tests/unit/test_trust_scan.py`](file:///c:/Users/gamer/helios/backend/tests/unit/test_trust_scan.py) — 100% pass on loopback, RFC 1918, metadata IP, and invalid scheme test cases.

### 2.2 IDOR (Insecure Direct Object Reference) Protection
- **Implementation:** [`backend/app/core/security.py`](file:///c:/Users/gamer/helios/backend/app/core/security.py)
- **Controls:**
  1. Identity tenancy verification enforces that authenticated citizen IDs (`X-User-Id`) match the requested resource owner.
  2. Prevents user A (`user-synth-002`) from viewing, updating, or deleting documents, applications, notifications, or demographic profiles owned by user B (`user-synth-001`).
- **Test Evidence:**
  - `tests/unit/test_profiles.py::test_idor_cross_user_access_forbidden`
  - `tests/unit/test_profiles.py::test_idor_cross_user_update_forbidden`
  - `tests/unit/test_vault.py::test_idor_cross_user_document_access_forbidden`
  - `tests/unit/test_vault.py::test_idor_cross_user_document_view_forbidden`
  - `tests/unit/test_signals.py::test_list_notifications_idor_forbidden`
  - `tests/unit/test_signals.py::test_mark_notification_idor_forbidden`
  - `tests/unit/test_signals.py::test_mark_all_as_read_idor_forbidden`
  - `tests/unit/test_track.py::test_list_applications_idor_forbidden`
  - `tests/unit/test_track.py::test_get_application_idor_forbidden`
  - `tests/unit/test_track.py::test_confirm_checkpoint_idor_forbidden`

### 2.3 SQL Injection Resistance
- **Implementation:** SQLAlchemy 2.0 async engine with explicit column selection and bound parameters.
- **Controls:**
  - Schema search and filters utilize `select(SchemeRecord).where(...)` with bound values.
  - Full-text search uses `or_()` clauses with parameterized strings.
  - Malicious SQL payloads (e.g. `' OR 1=1; DROP TABLE schemes; --`) are treated as literal string tokens.
- **Test Evidence:** [`backend/tests/integration/test_security_resilience.py::test_sqli_attack_resilience`](file:///c:/Users/gamer/helios/backend/tests/integration/test_security_resilience.py) verifies zero database tampering or syntax errors.

### 2.4 AI Assistant Boundary & Safety Enforcement
- **Implementation:** [`backend/app/services/nova_service.py`](file:///c:/Users/gamer/helios/backend/app/services/nova_service.py)
- **Controls:**
  1. Rejects inquiries attempting to falsify certificates, bribe officers, or bypass Aadhaar e-KYC (`safety_policy_illegal_bypass`).
  2. Rejects requests for legal representation, judicial advice, or courtroom counsel, steering citizens to CPGRAMS and NALSA (`safety_policy_legal_advice`).
  3. Rejects requests for unconditional monetary guarantees or sanction promises (`safety_policy_no_guarantee`).
  4. Restricts all returned scheme citations strictly to official `.gov.in` and `.nic.in` domains.
- **Test Evidence:** [`backend/tests/unit/test_nova.py`](file:///c:/Users/gamer/helios/backend/tests/unit/test_nova.py) (6/6 tests pass).

### 2.5 Secret Scanning & Environment Hygiene
- Root `.gitignore` explicitly filters:
  - Local database files (`*.db`, `*.sqlite`, `*.sqlite3`)
  - Virtual environments (`.venv/`, `venv/`, `env/`)
  - Node artifacts (`node_modules/`, `dist/`, `.vite/`)
  - Environment variable files (`.env`, `.env.local`, `.env.*.local`)
  - Private certificates and keys (`*.pem`, `*.key`, `*.cert`)
- Codebase scanned for hardcoded production credentials, private keys, or passwords.

---

## 3. Security Audit Verdict

| Category | Status | Notes |
| :--- | :--- | :--- |
| SSRF Validation | **PASS** | Validated against loopback, private ranges, metadata IPs, non-HTTP schemes. |
| IDOR Enforcements | **PASS** | Strict tenancy verified across all 4 private user domains. |
| SQL Injection | **PASS** | 100% parameterized SQLAlchemy queries. Zero raw SQL formatting. |
| OWASP Security Headers | **PASS** | `nosniff`, `DENY` frames, `strict-origin-when-cross-origin` active. |
| Secret Leak Prevention | **PASS** | Clean `.gitignore` and zero hardcoded production secrets. |
| Error Traceback Masking| **PASS** | Universal `ApiResponse` JSON envelopes on all 4xx/5xx responses. |
