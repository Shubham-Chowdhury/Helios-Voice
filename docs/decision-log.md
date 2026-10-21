# Engineering Decision Log — Helios / Find My Yojna

**Date:** 2026-10-21  
**Project:** Helios (Backend for Find My Yojna)  
**Document Status:** Canonical & Versioned

---

## Decision 1: Canonical API Response & Error Envelope
- **Context:**  
  `docs/API-INTEGRATION.md` in the frontend described `{ data, status: 'success' | 'error', message?, timestamp }`. However, `src/types/api-response.ts` defines:
  ```typescript
  export interface ApiResponse<T> {
    success: boolean;
    data: T | null;
    error: ApiError | null;
    meta?: ApiResponseMetadata;
  }
  ```
  And `src/services/api-client.ts` (`FmyApiClient`) directly verifies:
  ```typescript
  if (payload && typeof payload === 'object' && 'success' in payload && 'data' in payload) {
    return payload as ApiResponse<T>;
  }
  ```
- **Decision:**  
  Adopt `{ success: bool, data: Optional[T], error: Optional[ApiError], meta: Optional[ApiResponseMetadata] }` as the canonical backend envelope across all routes.
  - On HTTP 200/201: return `{ "success": true, "data": ..., "error": null, "meta": { "requestId": ..., "timestamp": ..., "apiVersion": "v1" } }`.
  - On HTTP 4xx/5xx: return `{ "success": false, "data": null, "error": { "code": ..., "message": ..., "status": ..., "timestamp": ..., "path": ... }, "meta": ... }`.
  This guarantees 100% plug-and-play compatibility with `FmyApiClient` without requiring conflicting modifications to the frontend client.

---

## Decision 2: Scope of Nova Backend Service
- **Context:**  
  `context.md` Section 3.9 and `ANTIGRAVITY_MASTER_PROMPT.md` Section C.5 required checking whether Nova has an actual service contract.
- **Audit Findings:**  
  - No `nova-service.ts` exists in `src/services/`.
  - `App.tsx` (lines 476–535) implements Nova completely on the client side using a simulated handler (`handleSendNovaMessage`) with static canned responses and hardcoded citations.
  - No network calls to `/api/v1/nova` or assistant endpoints are made by `App.tsx`.
- **Decision:**  
  Do not invent an unauthorized or speculative Nova backend during core phases. Core welfare logic and eligibility calculations remain strictly in the deterministic rule engine. In Phase 11, we will provide a clean, provider-agnostic `/nova/chat` endpoint with mock fallback and source citations for optional integration, without altering client-side Nova behavior unless requested.

---

## Decision 3: Document Vault Contracts & File Handling
- **Context:**  
  The frontend UI contains document upload components (`DocumentUploadZone`), but `src/services/document-service.ts` exposes:
  - `GET /vault/documents?user_id=...`
  - `GET /vault/documents/{documentId}`
  - `POST /vault/documents/metadata` (JSON body)
  - `POST /vault/documents/{documentId}/confirm` (JSON body: `{ fields: { ... } }`)
  - `DELETE /vault/documents/{documentId}`
- **Decision:**  
  Implement the exact HTTP contract expected by `HttpDocumentService` (`POST /vault/documents/metadata`, `confirm`, `delete`). For completeness and security, add a safe private multipart upload endpoint (`POST /vault/documents/upload`) with MIME/magic-byte validation, secure storage abstraction, and encryption at rest, keeping it ready for future direct file transfer.

---

## Decision 4: Identity, Ownership, and Authentication Strategy
- **Context:**  
  The frontend prototype transmits `userId` in query strings (`?user_id=...`) and path parameters (`/profiles/{userId}`). In production, trusting client-provided `userId` introduces critical IDOR vulnerabilities.
- **Decision:**  
  Implement a dual-mode security architecture:
  1. Development / Demo Mode: Allow demo persona IDs (e.g., `user-synth-001`, `user-1`) for testing and mock compatibility.
  2. Production Security: Derive the authenticated principal from a verified token/session header (`Authorization: Bearer <token>` or session cookie). Enforce strict object-level ownership checks (users may only view/modify their own profiles, documents, applications, and notifications). Cross-user access attempts return HTTP 403 `FORBIDDEN`.

---

## Decision 5: TrustScan Verification Endpoint Request Schema
- **Context:**  
  `docs/API-INTEGRATION.md` mentioned `{ content: string, type: string }`, but the actual production code in `src/services/trust-scan-service.ts` sends:
  ```typescript
  return this.client.post<SchemeVerificationReport>('/trust-scan/verify', {
    target: queryOrUrl,
  });
  ```
- **Decision:**  
  The endpoint `POST /trust-scan/verify` must accept `{ target: str }` as its primary field, while optionally accepting `{ content: Optional[str], type: Optional[str] }` for backward compatibility.

---

## Decision 6: Match Eligibility Request Schemas
- **Context:**  
  `HttpEligibilityService` in `src/services/eligibility-service.ts` calls:
  - `POST /matching/evaluate/{schemeId}` with body `{ demographics: UserDemographics }`.
  - `POST /matching/batch-evaluate` with body `{ scheme_ids: SchemeId[], demographics: UserDemographics }`.
- **Decision:**  
  Use these exact paths and body schemas in the FastAPI backend routers.

---

## Decision 7: Frontend Baseline Failure Tracking
- **Context:**  
  Running `npm.cmd run typecheck` and `npm.cmd run build` against the unedited frontend yielded:
  - `src/App.tsx(42,25): error TS6133: 'Card' is declared but its value is never read.`
  - `src/App.tsx(42,31): error TS6133: 'CircularProgress' is declared but its value is never read.`
- **Decision:**  
  Record this baseline failure in `docs/test-report.md`. In Phase 12 (Frontend Integration), we performed the minimal fix (cleaning up unused imports in line 42 of `src/App.tsx`) so that the build succeeds cleanly.

---

## Decision 8: Signals & Application Track State Consistency
- **Context:**  
  The frontend `signals-service.ts` and `track-service.ts` require state operations: atomic `POST /signals/read-all`, single notification acknowledgement `PATCH /signals/{id}/read`, and explicit checkpoint confirmations `POST /track/applications/{id}/checkpoints`.
- **Decision:**  
  Implement atomic database updates with SQLAlchemy `flag_modified` for nested JSON timeline dictionaries and explicit timestamp recording for citizen audit trails. Enforce strict IDOR verification so citizens cannot acknowledge or alter records of another user.

---

## Decision 9: Nova Assistant Refusal Safety Boundaries
- **Context:**  
  While Nova in `App.tsx` is client-side simulated, the backend contract must guarantee high-assurance refusal boundaries against legal liability and fraud when exposed over the network.
- **Decision:**  
  The `/nova/chat` endpoint enforces 3 hard refusal boundaries: (1) `safety_policy_illegal_bypass` (refusing to forge certificates or bypass e-KYC), (2) `safety_policy_legal_advice` (refusing courtroom representation, steering to CPGRAMS/NALSA), and (3) `safety_policy_no_guarantee` (refusing unconditional monetary promises). Citations are strictly restricted to official government domains.

---

## Decision 10: Multi-Stage CI & Delivery Strategy
- **Context:**  
  Automated verification is needed across both Python and Node runtimes to maintain regression freedom.
- **Decision:**  
  Create `.github/workflows/ci.yml` running parallel matrix jobs: backend Ruff linting, Pytest test suite with 75 tests, and frontend `npm run typecheck` and `npm run build`.

