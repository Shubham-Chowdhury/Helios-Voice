# Helios / Find My Yojna — Backend Implementation Plan

**Execution Model:** Small phases with explicit verification gates. Advance automatically only when phase-specific tests pass.

---

## Phase Overview & Dependency Graph

```mermaid
graph TD
    P0[Phase 0: Source & Environment Audit] --> P1[Phase 1: Foundation & Project Skeleton]
    P1 --> P2[Phase 2: Database, Models & Migrations]
    P2 --> P3[Phase 3: Identity, Profile & Consent]
    P2 --> P4[Phase 4: Discover & Schemes Catalog]
    P3 & P4 --> P5[Phase 5: Deterministic Match Engine]
    P4 --> P6[Phase 6: TrustScan & SSRF Protection]
    P3 --> P7[Phase 7: Vault & Document Lifecycle]
    P4 --> P8[Phase 8: Pulse & Update Ingestion]
    P3 & P8 --> P9[Phase 9: Signals & Notifications]
    P3 & P4 --> P10[Phase 10: Track & Application Progress]
    P4 & P5 --> P11[Phase 11: Nova Provider & Refusal Architecture]
    P3 & P4 & P5 & P6 & P7 & P8 & P9 & P10 & P11 --> P12[Phase 12: Frontend Integration]
    P12 --> P13[Phase 13: Security, Resilience & Performance]
    P13 --> P14[Phase 14: CI, Operations, Delivery & Git Release]
```

---

## Detailed Phase Breakdown & Quality Gates

### Phase 0: Exhaustive Source & Environment Audit
- **Tasks:**
  1. Inspect frontend archive and extract cleanly.
  2. Inventory all frontend TypeScript services, types, mock data, and components.
  3. Reconcile response envelope and error schemas (`src/types/api-response.ts` vs `docs/API-INTEGRATION.md`).
  4. Audit tool availability (Terminal, Python, Node, MCP, Ponytail, Apper).
  5. Run baseline checks (`npm run typecheck`, `npm run build`) and record pre-existing errors.
  6. Inspect Git repository state and verify remote.
- **Exit Gate:** `docs/tool-availability.md`, `docs/decision-log.md`, `docs/frontend-contract-matrix.md`, `docs/implementation-plan.md`, `docs/test-report.md`, and `docs/blockers.md` committed/recorded.

### Phase 1: Foundation & Project Skeleton
- **Tasks:**
  1. Initialize `backend/` directory structure: `app/main.py`, `core/`, `api/v1/`, `db/`, `models/`, `schemas/`, `services/`, `tests/`.
  2. Pin Python dependencies in `backend/pyproject.toml` (FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, HTTPX, pytest, pytest-asyncio, uvicorn).
  3. Implement core configuration (`core/config.py`), structured logging (`core/logging.py`), error normalization (`core/errors.py`), and standardized response wrapper.
  4. Implement `/health/live` and `/health/ready` endpoints.
  5. Provide `.env.example`, `.gitignore`, and startup verification script.
- **Exit Gate:** Tests for health endpoints and response wrappers pass; server boots cleanly.

### Phase 2: Database, Models & Migrations
- **Tasks:**
  1. Setup SQLAlchemy 2 async engine, base model, session management (`db/session.py`).
  2. Define database entities: Users, Profiles, Schemes, Criteria, Documents, TrustScan Reports, Pulse Updates, Notifications, Applications.
  3. Setup Alembic configuration and initial migration script.
  4. Provide fixture seeding script from synthetic datasets (`MOCK_SCHEMES`, `REAL_SCHEMES`, etc.).
  5. Clean migration tests.
- **Exit Gate:** Clean migration runs; seed script executes; DB integration tests pass.

### Phase 3: Identity, Profile & Consent
- **Tasks:**
  1. Implement routers for `GET /profiles/{userId}`, `PATCH /profiles/{userId}`, `POST /profiles/{userId}/consent`.
  2. Implement user ownership enforcement and demo persona resolution.
  3. Consent versioning and audit record persistence.
- **Exit Gate:** Unit and API contract tests pass; unauthorized cross-user access rejected with HTTP 403.

### Phase 4: Discover (Government Scheme Catalog)
- **Tasks:**
  1. Implement `GET /schemes` with filters (`category`, `state`, `jurisdiction`, `q`, `page`, `page_size`).
  2. Implement `GET /schemes/{id}`, `GET /schemes/slug/{slug}`, `GET /schemes/search`.
  3. Ensure "All India" state logic and exact pagination schema match frontend.
- **Exit Gate:** Contract tests verifying exact `YojnaScheme` and `PaginatedResponse` shapes pass.

### Phase 5: Match (Deterministic Eligibility Engine)
- **Tasks:**
  1. Implement deterministic rule engine supporting operators (`equals`, `in`, `less_than`, `between`, etc.).
  2. Implement `POST /matching/evaluate/{schemeId}` and `POST /matching/batch-evaluate`.
  3. Distinguish `eligible`, `potentially_eligible`, `ineligible`, and `insufficient_information`.
  4. Generate transparent criteria explanations and missing information prompts.
- **Exit Gate:** Unit tests with edge-case demographics and batch evaluation pass.

### Phase 6: TrustScan & SSRF Protection
- **Tasks:**
  1. Implement `POST /trust-scan/verify`, `GET /trust-scan/reports/{id}`, `GET /trust-scan/recent`.
  2. Implement strict SSRF defenses: reject loopback, private RFC 1918, link-local, IPv4-mapped IPv6, and cloud metadata IPs.
  3. Implement DNS resolution checks, redirect inspection, timeout limits, and official `.gov.in` registry lookup.
  4. Preserve honest inconclusive states (`unable_to_verify`).
- **Exit Gate:** SSRF security tests pass; verification reports match frontend schema.

### Phase 7: Vault (Document Organization & Lifecycle)
- **Tasks:**
  1. Implement `GET /vault/documents`, `GET /vault/documents/{id}`.
  2. Implement `POST /vault/documents/metadata`, `POST /vault/documents/{id}/confirm`, `DELETE /vault/documents/{id}`.
  3. Provide private storage abstraction and multipart upload endpoint.
- **Exit Gate:** Privacy tests pass; document lifecycle transitions pass.

### Phase 8: Pulse & Update Ingestion
- **Tasks:**
  1. Implement `GET /pulse/updates`, `GET /pulse/updates/{id}`.
  2. Implement scheme update ingestion logic with content deduplication and provenance metadata.
- **Exit Gate:** Update query filtering tests and ingestion idempotency tests pass.

### Phase 9: Signals & Notifications
- **Tasks:**
  1. Implement `GET /signals`, `PATCH /signals/{id}/read`, `POST /signals/read-all`.
  2. Ensure idempotent read marking and user isolation.
  3. Implement deadline reminder generator matching user notification preferences.
- **Exit Gate:** Idempotent mark-read tests and ownership tests pass.

### Phase 10: Track (Application Guidance & Checkpoints)
- **Tasks:**
  1. Implement `GET /track/applications`, `GET /track/applications/{id}`.
  2. Implement `POST /track/applications/{id}/checkpoints`.
  3. Validate allowed state and checkpoint transitions.
- **Exit Gate:** State transition tests and checkpoint confirmation tests pass.

### Phase 11: Nova Provider & AI Refusal Architecture
- **Tasks:**
  1. Implement optional `/nova/chat` router with provider abstraction, citations, and bounding.
  2. Enforce strict refusal rules: model never determines legal eligibility or overrides rules.
- **Exit Gate:** Provider tests with mock completions and prompt-injection safety tests pass.

### Phase 12: Frontend Integration
- **Tasks:**
  1. Resolve pre-existing unused import lint/typecheck error in `src/App.tsx:42`.
  2. Configure frontend environment `VITE_FMY_USE_MOCK=false` against local backend.
  3. Verify end-to-end user journeys (Discover, Match, TrustScan, Pulse, Vault, Signals, Track).
- **Exit Gate:** `npm run typecheck` and `npm run build` pass; live API communication confirmed.

### Phase 13: Security, Resilience & Performance
- **Tasks:**
  1. Security audit: CORS, SQL injection defense, IDOR prevention, SSRF boundaries, rate limiting.
  2. Resilience audit: transient failure retries, timeout handling, database connection recovery.
- **Exit Gate:** Security test suite passes; no secrets in logs or git.

### Phase 14: CI, Operations, Delivery & Git Release
- **Tasks:**
  1. Create GitHub Actions CI workflow (`.github/workflows/ci.yml`).
  2. Create Dockerfile, `docker-compose.yml`, operational runbooks, root README.
  3. Verify git status and commit clean milestones.
  4. Safe push to private remote `https://github.com/Shubham-Chowdhury/Helios.git`.
- **Exit Gate:** CI passes; clean git status; verified remote push.

### Phase 15: Production-Ready RAG Pipeline & Multi-Source Ingestion
- **Tasks:**
  1. Conduct comprehensive RAG codebase audit (`docs/rag-implementation-audit.md`).
  2. Implement database models for documents and chunks with versioning, SHA-256 hashes, and metadata (`backend/app/models/rag.py`).
  3. Create Alembic migration for RAG tables (`1e043df07a36_add_rag_tables.py`).
  4. Implement text cleaner, HTML stripper, currency standardizer, token estimator, and section chunker with context titles (`backend/app/services/rag/processor.py`).
  5. Implement 384-dimensional dense semantic embedding engine with domain clusters (`backend/app/services/rag/embeddings.py`).
  6. Implement Hybrid Retriever combining dense cosine similarity, stopword-filtered lexical scoring, and Reciprocal Rank Fusion (RRF) with metadata filtering (`backend/app/services/rag/retriever.py`).
  7. Implement permitted ingestion adapters with live official API probing and resilient canonical snapshots (`myScheme`, `India.gov.in`, `National Scholarship Portal`, `data.gov.in`).
  8. Implement change detection, atomic chunk purging, and version incrementing in `IngestionPipeline`.
  9. Implement `GroundedRAGGenerator` with prompt injection filters, substantive relevance gating, official citation extraction, and external LLM hooks.
  10. Wire endpoints `POST /nova/chat`, `POST /nova/rag/ingest`, and `GET /nova/rag/search`.
  11. Add automated test suite for chunking, hashing, version incrementing, prompt injection refusals, unsupported claim boundaries, and API endpoints (`tests/unit/test_rag_pipeline.py`).
- **Exit Gate:** 83/83 backend tests passing; 0 ruff lints; frontend typecheck and production build passing.

