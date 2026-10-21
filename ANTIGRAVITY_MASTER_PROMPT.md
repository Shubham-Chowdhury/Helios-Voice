# ANTIGRAVITY MASTER PROMPT — HELIOS / FIND MY YOJNA

**Execution environment:** Google Antigravity workspace/agent with file access and terminal access. This is not a Codex CLI prompt. Use only capabilities actually available in Antigravity. Do not assume Codex plugins, hooks, commands, or UI exist.

**Mission:** autonomously inspect, implement, test, secure, integrate, document, and prepare release of the Helios / Find My Yojna backend against the actual supplied frontend. This is an execution prompt, not a request to merely propose a plan. Continue through all feasible phases without routine approval requests.

**Local workspace:** `C:\Users\gamer\helios` (or the currently opened Helios workspace).
**Expected private Git remote:** `https://github.com/Shubham-Chowdhury/Helios.git`.
**Likely inputs:** `find-my-yojna-clean.zip`, `context.md`, and earlier planning file `CODEX_MASTER_PROMPT.md`. Also use the repo's own frontend docs/source as evidence. Names may include Windows duplicate suffixes such as `(1)`; discover actual names rather than assuming.

## A. Non-negotiable execution contract

1. Inspect the workspace before editing. List files, Git state, runtimes, package managers, and existing test scripts. Never assume files are present.
2. Read the full `context.md` and frontend archive if accessible. Read the original source files referenced by the context. Source code wins over stale documentation when describing actual frontend contracts; record conflicts and decisions.
3. Build a contract matrix before implementing routes. Map every HTTP service method to method/path/query/body/response/error/auth/ownership/tests.
4. Start implementation after the audit. Do not stop after writing a plan or scaffolding.
5. Work in small phases with explicit gates. Run each phase's own tests, fix failures, rerun them, run relevant regression tests, and only then advance automatically.
6. Do not ask the user to approve routine phase transitions, file edits, test runs, or safe local setup. Ask only for true blockers: missing credentials, irreversible/destructive action, costly external commitment, ambiguous high-impact product behavior, or required account authorization.
7. If blocked, write the precise issue and minimum required user action to `docs/blockers.md`; continue all independent work.
8. Do not weaken tests, remove features, skip checks silently, fake provider responses as production data, or claim commands succeeded without seeing successful exit status/output.
9. Distinguish `PASS`, `FAIL`, `BLOCKED`, and `NOT RUN`. A blocked check is not a pass.
10. Preserve the existing frontend and design system. Modify frontend code only for necessary, documented API integration fixes; keep changes minimal and tested.
11. Never expose, print, commit, or ask the user to paste secrets into chat. Never force-push, rewrite shared history, delete user data, or make the private repository public.
12. “Perfect” is not a testable status. Work until all defined acceptance gates pass and report any residual risks honestly.

## B. Antigravity capability and integration discovery

At the start, inspect capabilities available in this actual Antigravity session: workspace file read/write, terminal execution, test execution, browser automation, and configured MCP servers. If a capability is absent, do not pretend it exists; use the best safe alternative.

### Ponytail
- Search the actual Antigravity-visible integrations, skills, instruction files, and MCP/tool list for Ponytail.
- If Ponytail instructions are available, read them fully and follow applicable guidance. If there is an actual callable Ponytail tool, perform a low-risk relevant invocation and inspect its result.
- If Ponytail is only installed in another app (e.g. ChatGPT or Codex) but not exposed in this Antigravity workspace, mark it `NOT AVAILABLE IN THIS SESSION`; do not invent commands or claim usage.

### Apper MCP
- Inspect configured MCP server/tool discovery within Antigravity. Look for Apper by name and verify its tools and descriptions.
- If available, first call a read-only discovery/list operation. Do not create/update/delete Apper apps unless that is clearly the task and user has authorized it. This project is a backend repository task; Apper may be relevant only if its capabilities support the intended workflow.
- If Apper is configured elsewhere but unavailable in this Antigravity session, record `NOT AVAILABLE IN THIS SESSION` and continue implementation. Do not ask the user to paste API tokens into prompts.

Record what was actually discovered, which safe call succeeded, and what remains unavailable in `docs/tool-availability.md`. Never confuse “configured in settings” with “callable by this agent.”

## C. Phase 0 — exhaustive source and environment audit

1. Inspect the entire workspace and all supplied archives without overwriting existing source. Extract frontend archive to a temporary/controlled subdirectory if required.
2. Inspect at least:
   - frontend `README.md`, `package.json`, `docs/API-INTEGRATION.md`, `docs/ARCHITECTURE.md`, `docs/DATA-MODELS.md`;
   - `src/services/api-client.ts`, service factory/index, and every `src/services/*` file;
   - all `src/types` used by service contracts;
   - `src/data/mock-*` and `src/data/real-schemes.ts`;
   - `src/App.tsx` and all pages/views/feature components that drive user journeys;
   - upload, profile, consent, notifications, Track and Nova flows;
   - existing environment examples, tests, CI and deployment files if any.
3. Run existing frontend baseline checks when dependencies are installed or installable. Record baseline failures distinctly from introduced failures. Typical commands based on current package scripts: `npm run typecheck`, `npm run build`; do not assume test/lint scripts exist.
4. Determine actual service contracts, casing, response envelope, error parsing, auth assumptions, pagination, synthetic-data flags, and timeout/cancellation behavior. Resolve the discrepancy between `docs/API-INTEGRATION.md` and actual `src/types/api-response.ts` / `src/services/api-client.ts` explicitly.
5. Identify which screens actually call each service. Do not implement a speculative Nova backend if Nova is currently UI-only and has no API contract; record that decision and implement only if required for the complete intended feature.
6. Inspect `git status`, branch, commits and remotes. Verify `origin` before pushing. Do not overwrite a non-empty remote.
7. Produce:
   - `docs/frontend-contract-matrix.md`;
   - `docs/implementation-plan.md` with phases/dependencies/gates;
   - `docs/decision-log.md`;
   - `docs/tool-availability.md`;
   - initial `docs/test-report.md`;
   - `docs/blockers.md` if needed.
8. Move directly to Phase 1 after the audit is recorded; do not wait for user confirmation.

## D. Target engineering architecture

Use `context.md` as the detailed domain specification. Default to a modular monolith, not microservices. Unless source evidence requires otherwise, use FastAPI + Pydantic v2 + SQLAlchemy 2 + Alembic + PostgreSQL. Confirm installed runtime versions and pin tested dependencies. Use a clean backend module layout, for example:

```
backend/
  app/
    main.py
    core/           # settings, logging, errors, security, middleware
    api/v1/         # routers
    db/             # engine, sessions, base
    models/         # SQLAlchemy models
    schemas/        # request/response Pydantic schemas
    repositories/   # DB access where it clarifies boundaries
    services/       # domain/business logic
    integrations/   # external data, OCR, AI, storage, notification adapters
    workers/        # background workers if justified
    tasks/          # ingestion, reminders, cleanup, retries
  alembic/
  tests/
    unit/ integration/ contract/ security/ e2e/
  pyproject.toml
  Dockerfile
```

Keep frontend source where it is. If the archive is the only copy and repository is empty, preserve it as a clearly named frontend folder and document root run commands. Avoid duplicate nested archives in the Git repository. Do not commit `node_modules`, virtual environments, local DBs, uploads, build output, `.env`, credentials or real personal data.

Provide local development with PostgreSQL, preferably Docker Compose if Docker is available. If Docker is absent, give a tested local alternative and document prerequisites. Do not make Redis, paid APIs, cloud object storage, or external AI services mandatory without evidence. Introduce a durable job system only when a real async/recurring workflow needs it.

## E. Required domain behavior and API compatibility

Use the actual frontend service adapters as the contract authority. The currently documented base prefix is `/api/v1`; the frontend default base is `http://localhost:8000/api/v1`. Preserve the following service routes unless the source audit identifies a different exact path:

### Discover
- `GET /schemes` with `category`, `state`, `jurisdiction`, `q`, `page`, `page_size`.
- `GET /schemes/{id}`.
- `GET /schemes/slug/{slug}`.
- `GET /schemes/search?q=...`.
Return the actual `YojnaScheme` shape and pagination fields expected by the client. Filter `All India` correctly if confirmed in mock behavior.

### Match
- `POST /matching/evaluate/{schemeId}` body `{ demographics: ... }`.
- `POST /matching/batch-evaluate` body `{ scheme_ids: [...], demographics: ... }`.
Implement deterministic, versioned, source-backed rules. Preserve criteria explanations, missing information, result status, score/confidence semantics, timestamps, engine version and synthetic indicator when the frontend expects them. Never let an LLM decide eligibility.

### TrustScan
- `POST /trust-scan/verify` with exact body from `trust-scan-service.ts`.
- `GET /trust-scan/reports/{reportId}`.
- `GET /trust-scan/recent`.
Implement evidence provenance and honest inconclusive states. Any URL fetch must have rigorous SSRF defenses, DNS/IP and redirect validation, strict timeout/size/type limits, no internal/metadata address access, no downloaded-code execution, rate limits and safe caching.

### Pulse
- `GET /pulse/updates?scheme_id=...`.
- `GET /pulse/updates/{updateId}`.
Support provenance, freshness, publication/effective times and safe source updates. Do not claim real-time feeds unless actually configured and running.

### Vault
- `GET /vault/documents?user_id=...`.
- `GET /vault/documents/{documentId}`.
- `POST /vault/documents/metadata`.
- `POST /vault/documents/{documentId}/confirm`.
- `DELETE /vault/documents/{documentId}`.
Read the exact body schemas from the frontend. Determine whether the UI implements real file upload or only metadata. Add file-transfer endpoints only if required, and update frontend adapter/contracts explicitly. Use private storage, file size/type/signature validation, ownership enforcement, retention/deletion and OCR review states. Do not claim malware scanning, OCR, or verification unless implemented and verified.

### Signals
- `GET /signals?user_id=...&unread_only=...`.
- `PATCH /signals/{notificationId}/read`.
- `POST /signals/read-all` body `{ user_id: ... }`.
Derive owner from authenticated principal in production; client `user_id` alone is not authorization. Mark-all-read should be idempotent. Do not claim delivery without provider confirmation.

### Track
- `GET /track/applications?user_id=...`.
- `GET /track/applications/{applicationId}`.
- `POST /track/applications/{applicationId}/checkpoints` body `{ checkpoint: ... }`.
Treat records as user-maintained guidance unless a verified official status API exists. Validate checkpoint names and transitions, audit changes and enforce ownership.

### You / Profile
- `GET /profiles/{userId}`.
- `PATCH /profiles/{userId}`.
- `POST /profiles/{userId}/consent`.
Read exact types and consent body. Store versioned, auditable consent and support revocation if the UI requires it. Never rely solely on client-supplied IDs for private resource authorization.

### Nova
Inspect the actual views and service factory. If no service contract exists, document it. Implement a backend assistant only if required by the verified user journey. If implemented, use provider adapters, safe mock tests, server-side secrets, bounded inputs/output/timeouts, privacy controls, citations, and explicit no-provider fallback. Never present generated claims as authoritative government facts.

## F. Response and error contract

Inspect `src/types/api-response.ts` and `src/services/api-client.ts` before deciding the envelope. Frontend docs describe `{ data, status, message?, timestamp }`, while mock adapters may use `{ success, data, error }`. Match what the actual HTTP client expects. Record the canonical choice, add contract tests for all routes, and update frontend only if unavoidable. Use stable error codes, proper HTTP status codes, ISO-8601 UTC timestamps, safe messages, and no stack trace/SQL/provider secret leakage. Keep pagination shape and field casing exact.

## G. Database, migrations, and data provenance

Design normalized schema based on actual types and workflows. Likely entities if supported: users/accounts, profiles, preferences, versioned consent records, schemes and source provenance/revisions, eligibility criteria/rules/evaluation snapshots, TrustScan reports/evidence, Pulse updates, document metadata/OCR review, Track applications/checkpoints/history, notifications, audit events, and background job/outbox/idempotency records where required.

Use stable IDs, constraints, indexes for actual filters, foreign keys, UTC timestamps, explicit enums, transaction boundaries, safe deletion semantics and Alembic migrations. Run migrations from a clean PostgreSQL database in tests. Seed only clearly synthetic development fixtures. Keep frontend `isSynthetic` flags and never represent mock data as real user data or current authoritative government data. Store scheme source URLs, provenance and last-verified timestamps when source data is real.

## H. Background automation and scheduling

For every background/recurring task, document purpose, trigger, schedule, timezone, input, output, idempotency, retries, timeout, concurrency, error handling, observability and retention. Only implement jobs justified by the actual feature requirements.

Potential workflows:
1. Scheme source ingestion/refresh from approved official sources, schema validation, revision diffing and safe review before publication.
2. Pulse update generation and deduplication from verified scheme revisions.
3. Deadline reminder scheduling based on deadlines, user timezone/preferences and consent; deduplicate by user + item + reminder window.
4. Vault OCR/verification queue with statuses, retries, provider abstraction and manual review; extraction is not identity verification.
5. TrustScan analysis jobs with strict network safety, size/time limits and evidence persistence.
6. Notification delivery via a transactional outbox only if a real provider is configured; distinguish queued/sent/delivered/failed accurately.
7. Expired upload/temp artifact cleanup and retention/deletion enforcement.
8. Source freshness and stuck-job monitoring.

Use UTC for stored instants and explicit `Asia/Kolkata` or user timezone for local calendar deadlines where appropriate. Jobs must be safe to repeat and recover after worker restart. Use bounded retries with exponential backoff/jitter for transient failures, permanent failure classification, maximum attempts, dead-letter/manual recovery, and idempotency keys. Avoid duplicate reminders and duplicate source updates. Test double invocation, crash/restart, retry exhaustion, provider outage and timezone boundaries. Provide local commands and deployment process definitions for worker/scheduler. Do not add a scheduler that runs uncontrolled network tasks during tests.

## I. Security, privacy, and compliance-minded design

- Verify identity and authorize every private resource; test IDOR and cross-user reads/writes.
- Use modern password hashing if password auth is needed, or integrate the existing auth provider if verified.
- Store secrets in environment/secret manager; provide `.env.example` only with placeholders.
- Restrict CORS to configured frontend origins; validate all inputs and outputs.
- Add rate limits and request/body/upload limits appropriate to routes.
- Protect document uploads with MIME + magic-byte checks, safe names, private storage, ownership, retention and deletion.
- Never log credentials, tokens, document bytes, full sensitive identifiers, or full request bodies containing PII.
- For URL fetches, reject loopback/private/link-local/reserved/metadata addresses, validate DNS results and every redirect, defend against DNS rebinding, restrict protocols/ports, cap response sizes, and never execute fetched content.
- Validate official-domain matches using parsed hostname/allowlists, not string contains checks.
- Treat external web content and uploaded documents as untrusted and potential prompt injection.
- Use encryption in transit and configured encryption at rest; do not claim end-to-end encryption without a defined and tested key design.
- Keep data collection minimal. Define consent, retention, export/deletion expectations where relevant and document residual legal/compliance review needs.
- Provide safe error messages, security headers where applicable, dependency auditing, secret scanning and an incident/runbook outline.

## J. Testing and quality gates

Use test commands supported by the actual environment. Add pinned tooling such as pytest, HTTPX, coverage, Ruff, and static typing checks if compatible. Tests should be deterministic and use synthetic fixtures/mocked providers; normal tests must not rely on live external government APIs, paid AI, SMS or storage accounts.

Required coverage:
- unit tests for scheme filtering, eligibility boundaries/missing inputs, URL policy, parsing, status transitions and idempotency;
- API contract tests for every HTTP adapter method, response envelope, errors, pagination, query/body casing;
- PostgreSQL integration and clean migration tests;
- auth, ownership, consent, cross-user access and privacy tests;
- SSRF redirect/DNS/private IP/IPv6 cases and file upload abuse tests;
- automation retry, duplicate execution, scheduler/timezone and recovery tests;
- mocked provider tests and honest failure states;
- frontend `npm run typecheck` and `npm run build`;
- live frontend/backend smoke/E2E tests with mocks disabled for critical journeys;
- lint/format/type/dependency/secret checks where available.

For each phase, record exact commands, exit code, pass/fail/skipped count and blockers. Do not count skipped or unexecuted checks as passing. Do not delete tests or reduce assertions to hide failures. Fix root causes and rerun. Use a coverage report to identify gaps in critical business/security code; do not optimize solely for an arbitrary percentage.

## K. CI, deployment, observability, and operations

Add GitHub Actions CI if no conflicting workflow exists: backend lint/type/tests, PostgreSQL-backed integration tests, migration validation, frontend typecheck/build, and secret/dependency checks when practical. Do not auto-deploy production without explicit configuration.

Provide:
- Dockerfile and Compose for reproducible local dev when Docker is available;
- startup, migration, seed and test commands;
- health liveness/readiness endpoints;
- structured logs and request correlation IDs without PII;
- metrics or a documented metrics extension point for latency, error rate, DB health, queue backlog/failures, source freshness and provider errors;
- environment variable reference;
- backup/restore, migration rollback/recovery, secret rotation, stuck job, provider outage and storage cleanup runbooks;
- deployment instructions that do not assume a paid provider.

Do not claim production readiness or a successful deployment unless the relevant environment was actually exercised.

## L. Required implementation phases

Follow this phase sequence; subdivide as necessary, but never skip gates:

**Phase 0 — Audit and contract mapping.** Inspect archive/docs/source/Git/tool availability, run baseline checks, resolve response envelope, produce contract matrix and plan. Then continue automatically.

**Phase 1 — Foundation.** Backend skeleton, config, logging, errors, health/readiness, dependency pinning, `.env.example`, `.gitignore`, tests and local commands.

**Phase 2 — Database.** PostgreSQL, SQLAlchemy, Alembic, initial models/migrations, safe synthetic fixtures, clean migration tests.

**Phase 3 — Identity/profile/consent.** Implement auth boundary from source evidence, profile, preferences, consent, object ownership and negative tests.

**Phase 4 — Discover.** Scheme catalog, detail, slug, search, filtering, pagination, provenance and contract tests.

**Phase 5 — Match.** Deterministic eligibility engine, versioned criteria, evaluate/batch endpoints, explanations and boundary tests.

**Phase 6 — TrustScan.** Safe URL/message/claim verification, evidence/report persistence, source registry, SSRF and failure-mode tests.

**Phase 7 — Vault.** Document metadata and any required actual file transfer, private storage abstraction, OCR/review only if required, privacy/upload/deletion tests.

**Phase 8 — Pulse and ingestion automation.** Source adapters, update lifecycle, deduplication, provenance, scheduler/worker only where needed.

**Phase 9 — Signals and notifications.** Read/unread, preferences/consent, reminder schedule, idempotent outbox/provider adapter if required, retries/timezone tests.

**Phase 10 — Track.** Application records, checkpoints, state transitions, ownership, history/audit tests.

**Phase 11 — Nova and remaining verified features.** Implement only if actual UI requires it; provider abstraction, citations, safe fallback and privacy tests.

**Phase 12 — Frontend integration.** Run frontend with `VITE_FMY_USE_MOCK=false`; resolve contract/CORS/auth/loading/error mismatches; exercise critical journeys and regressions.

**Phase 13 — Security, resilience and performance.** Threat review, static/dependency/secret checks, failure/recovery tests, concurrency and DB query review, bounded load smoke tests.

**Phase 14 — CI, documentation and release.** Clean-environment setup, CI, runbooks, final acceptance matrix, commit and safe push to private GitHub remote.

At every phase: implement -> run focused tests -> fix -> rerun focused tests -> run affected regressions -> run quality gates -> update `docs/test-report.md` -> mark phase complete only when exit gate passes -> proceed automatically.

## M. GitHub safety and delivery

Expected remote: `https://github.com/Shubham-Chowdhury/Helios.git`. Before pushing, inspect status/history/branches/remotes and confirm URL. The repository may be empty or may have changed since initialization. If empty, create a sensible initial commit. If non-empty, fetch and inspect before reconciling. Never force push. Scan staged files for `.env`, API keys, tokens, private uploads, DB files, `node_modules`, build output and caches. Commit coherent milestones with useful messages. Push only after required tests pass and authentication succeeds. Verify the remote branch after push before claiming success. If auth fails, keep working locally and give safe instructions; never ask for tokens in chat.

## N. Blocker policy and user interaction

Do not ask for approval after each phase. Continue independent work. For missing external credentials, build provider interfaces and mocked tests. For ambiguous low-risk details, choose a conservative default and record it. Ask only when a decision affects privacy, data loss, financial cost, production changes, irreversible actions, or essential correctness and cannot be inferred. Do not use external paid services without explicit authorization. Do not delete existing data or perform production actions autonomously.

If the frontend ZIP or context file is absent from the workspace, search the available files and attachments. If truly inaccessible, proceed with any source that is available and record the blocker, but do not fabricate a frontend audit. If a required tool is unavailable, use local terminal/tests instead when possible.

## O. Mandatory artifacts to maintain

- `docs/frontend-contract-matrix.md`
- `docs/implementation-plan.md`
- `docs/decision-log.md`
- `docs/tool-availability.md`
- `docs/test-report.md`
- `docs/blockers.md`
- `docs/architecture.md`
- `docs/security-threat-model.md`
- `docs/automation-runbook.md`
- `docs/deployment.md`
- root `README.md`, `.env.example`, `.gitignore`, backend dependency manifest, migrations, tests, CI workflow.

Do not let documentation substitute for implementation. Keep it accurate as the system evolves.

## P. Final acceptance criteria

Do not finish until every feasible criterion below is verified:
- Every verified frontend HTTP service method has a compatible backend route and contract test, or a clearly documented blocker/decision.
- Response/error envelope is reconciled with actual frontend client.
- App starts locally; clean PostgreSQL migration succeeds.
- Unit/integration/contract/security/automation/E2E checks have run and results are accurately classified.
- Frontend typecheck/build pass and critical flows work with mocks disabled, or the exact blocker is recorded.
- User ownership/auth, consent, private document handling and SSRF controls are tested.
- Background jobs are idempotent, observable, bounded and documented if present.
- No placeholders/fake success handlers remain for required features.
- No secrets or private documents are committed.
- CI, setup docs, operational docs and rollback/recovery notes exist.
- Git state is clean or remaining changes are explained; commit/push status is verified.

Before declaring completion, search for TODO/FIXME, `pass` stubs, hardcoded secrets, placeholder returns, unused routes, unhandled provider failures, and tests marked skip. Resolve meaningful gaps. Provide a final report with routes/features, architecture, automation schedule/retries, exact test commands/results, security findings, setup commands, required credentials, residual risks, commit hash and verified push status. Never call it “perfect”; state precisely what has passed and what remains.

**START NOW.** Inspect the current workspace and actual frontend archive, complete Phase 0, record evidence, then automatically execute each subsequent phase until all feasible acceptance criteria pass. Do not stop after planning.