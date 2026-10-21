# Helios / Find My Yojna — Antigravity Engineering Context

**Purpose:** canonical product, architecture, API-contract, data, security, automation, testing, and delivery context for implementing the backend in Google Antigravity. This document is a specification, not proof that any backend feature already exists.

## 0. Authority and evidence rules

Use sources in this order: (1) actual frontend source and its TypeScript service/type definitions, (2) frontend's `docs/API-INTEGRATION.md`, `docs/DATA-MODELS.md`, and `docs/ARCHITECTURE.md`, (3) this context, (4) recorded decisions, (5) reasonable engineering inference. If sources conflict, record the conflict in `docs/decision-log.md`, preserve compatibility with the actual service adapters, and do not silently invent a contract.

The inspected archive is `find-my-yojna-clean(2).zip`, whose root folder is `find-my-yojna/`. It contains a React 18 + Vite + TypeScript frontend, domain services with HTTP and mock implementations, typed models, synthetic datasets, and feature components. It does **not** itself prove that a production backend, live integrations, real government feeds, authentication provider, storage provider, or deployment exists.

Some earlier backend planning material mentions feature names and architecture; use it as guidance only after confirming the frontend. In particular, do not treat an illustrative endpoint matrix as more authoritative than `src/services/*.ts`.

## 1. Product summary

**Product:** Find My Yojna (working platform/project name Helios). A citizen-facing Indian government welfare-scheme discovery and application-assistance platform. Its visible feature areas are:

- **Discover:** browse/search Central, State, and joint welfare schemes.
- **Match:** deterministic eligibility evaluation from profile demographics and scheme criteria.
- **TrustScan:** assess suspicious URLs, messages, documents, and scheme claims; show verdict, confidence, explanation, evidence, official portal links, and safety tips.
- **Pulse:** show policy amendments, scheme updates, and deadline changes.
- **Vault:** keep private document records, upload metadata/files, support OCR/extracted-field review and verification status.
- **Signals:** notifications and alerts, read/unread state.
- **Track:** user-managed application records, stage/progress, checklist and user-confirmed checkpoints.
- **You:** profile, demographics/income, language/accessibility/notification preferences, privacy and consent.
- **Nova:** assistant UI (orb/chat, suggested prompts/actions, source citations, feedback). Only implement live AI behavior if the actual UI/service contract requires it; do not make an LLM a source of truth for legal/eligibility decisions.

Brand/design context from frontend README: cream `#F5EEDD`, blue `#84B3CE` and `#16587B`, white surfaces, glassmorphism, Plus Jakarta Sans, Noto Sans Devanagari, reduced-motion support. Backend work should not unnecessarily modify the frontend design system.

## 2. Actual frontend architecture and commands

The archive's `package.json` names the app `find-my-yojna`, uses React `^18.3.1`, Vite `^5.4.11`, TypeScript `^5.6.3`, and scripts:

- `npm run dev`
- `npm run typecheck` (`tsc --noEmit`)
- `npm run build` (`tsc && vite build`)
- `npm run preview`

The service layer is explicitly interface-driven. Each domain service has an HTTP adapter and mock adapter, and the service factory chooses using `VITE_FMY_USE_MOCK`. The documented API root is `VITE_FMY_API_BASE_URL`, default `http://localhost:8000/api/v1`; timeout `VITE_FMY_API_TIMEOUT_MS`, default 15000 ms. Frontend live integration should use `VITE_FMY_USE_MOCK=false` only after the backend contract is compatible.

Important: the frontend mock adapters sometimes return `{ success, data, error }`, while `docs/API-INTEGRATION.md` describes a different standard envelope (`status`, `message`, `timestamp`) and a separate `ApiError` shape. Inspect `src/types/api-response.ts` and `src/services/api-client.ts` and reconcile the **actual live HTTP adapter expectations** before implementing the API. Do not blindly apply the older docs envelope. Document the canonical envelope decision and update the frontend only if necessary and explicitly justified.

## 3. Verified frontend API contract inventory

Base path documented by the frontend: `/api/v1`. These paths are derived from HTTP service calls in `src/services/`. The backend must inspect exact query keys, request bodies, return types, and URL construction from source before coding.

### 3.1 Discover — schemes

Source: `src/services/yojna-scheme-service.ts`.

- `GET /schemes` query keys: `category`, `state`, `jurisdiction`, `q`, `page`, `page_size`; returns paginated `YojnaScheme` data.
- `GET /schemes/{id}` returns a `YojnaScheme`.
- `GET /schemes/slug/{slug}` returns a `YojnaScheme`.
- `GET /schemes/search?q=...` returns `YojnaScheme[]`.

Mock list semantics: category/jurisdiction filters; state filter matches selected state or `All India`; text matching title/summary/tags; page defaults to 1, page size to 10; pagination fields are `items`, `total`, `page`, `pageSize`, `totalPages`, `hasNext`, `hasPrev`. Match casing and serialized field names expected by the actual client.

### 3.2 Match — eligibility

Source: `src/services/eligibility-service.ts`.

- `POST /matching/evaluate/{schemeId}` body `{ demographics: UserDemographics }`; returns one `SchemeEligibilityMatch`.
- `POST /matching/batch-evaluate` body `{ scheme_ids: SchemeId[], demographics: UserDemographics }`; returns `SchemeEligibilityMatch[]`.

`UserDemographics` fields evidenced in frontend docs/types include `age`, `gender` (`male|female|transgender|prefer_not_to_say`), `occupationCategory` (`farmer|student|salaried|self_employed|unemployed|homemaker|senior_citizen`), `socialCategory` (`general|obc|sc|st|minority`), `isDifferentlyAbled`, optional `disabilityPercentage`, `isBPLCardHolder`, `isRegisteredWorker`. Profile income fields include `annualHouseholdIncome` (INR), `incomeCertificateVerified`, `primarySourceOfLivelihood`. Inspect exact interfaces and casing in the archive before finalizing Pydantic schemas.

Eligibility results include `schemeId`, `schemeTitle`, a status such as `insufficient_information`, confidence/score, summary reasons, evaluated criteria, missing information, recommended action, evaluated timestamp, engine version, and `isSyntheticEvaluation` in mock examples. Preserve the actual `SchemeEligibilityMatch` schema exactly. The UI must distinguish confirmed rule results from incomplete inputs and synthetic/demo results. Use deterministic, versioned, traceable rules; never infer legal eligibility from an LLM answer.

### 3.3 TrustScan — verification

Source: `src/services/trust-scan-service.ts`.

- `POST /trust-scan/verify` with the exact body shape defined in that file (inspect before implementation); conceptually accepts a claim/input and query type (`url`, `message`, `document`, `scheme_name`).
- `GET /trust-scan/reports/{reportId}` returns one `SchemeVerificationReport`.
- `GET /trust-scan/recent` returns recent reports.

Report fields in frontend docs: `id`, `queryOrClaim`, `queryType`, `status`, `confidenceScore` (0–100), `evaluatedAt`, `verdictTitle`, `verdictExplanation`, optional `officialPortalUrl`, `evidence[]`, `safetyTips[]`. Inspect enums and evidence model. Never assert a claim is fake/verified without adequate evidence. Use statuses that can express unknown, inconclusive, unavailable, and needs-review if supported by frontend model; map to existing enums if constrained.

**Security:** any URL fetch is an SSRF boundary. Validate scheme, hostname, DNS results, IP ranges, redirect targets, ports, response size, content type, timeouts, and number of redirects. Reject localhost/private/link-local/reserved addresses, including IPv4-mapped IPv6 cases. Defend against DNS rebinding and validate every redirect. Prefer known official source registries and constrained fetching. Never execute downloaded content. A user-provided URL must never access cloud metadata or internal services.

### 3.4 Pulse — scheme updates

Source: `src/services/pulse-service.ts`.

- `GET /pulse/updates?scheme_id={optional}` returns `PulseSchemeUpdate[]`.
- `GET /pulse/updates/{updateId}` returns one update.

Mock behavior filters updates by `schemeId` if provided. Model fields and enum values must be read from `src/types/` and `src/data/mock-pulse.ts`. Updates need source/provenance, publication/effective dates, ingestion timestamps, and review state if external data is involved. Do not describe an update as real-time unless update frequency and source are actually established.

### 3.5 Vault — documents

Source: `src/services/document-service.ts`.

- `GET /vault/documents?user_id={userId}` returns `DocumentRecord[]`.
- `GET /vault/documents/{documentId}` returns one record.
- `POST /vault/documents/metadata` accepts the exact metadata body defined by the service and returns a record.
- `POST /vault/documents/{documentId}/confirm` accepts the exact confirmation body and returns an updated record.
- `DELETE /vault/documents/{documentId}` returns boolean success.

The docs describe an upload UI and `DocumentUploadZone`, `ExtractedInformationReview`, and document status components. The actual HTTP service contract shown in the archive creates metadata; do not invent a multipart upload endpoint without verifying whether upload is implemented elsewhere. If the UI requires actual file transfer, design a safe explicit upload contract and update the frontend service adapter as needed. Document model includes ID, user ID, document type, title, format (`pdf|jpg|png` in docs), size bytes, verification status, uploaded timestamp, optional expiry and extracted OCR fields, synthetic flag.

Privacy is critical. Do not store uploaded documents in a public folder or Git. Enforce per-user authorization on every operation, strict size/type/signature validation, safe storage, encryption in transit and at rest where configured, retention/deletion behavior, and safe OCR provider boundaries. Do not persist full Aadhaar or sensitive identifiers unnecessarily. Redaction/minimization must be documented. Do not claim end-to-end encryption unless it is genuinely implemented with a defined key model.

### 3.6 Signals — notifications

Source: `src/services/signals-service.ts`.

- `GET /signals?user_id={userId}&unread_only={boolean}` returns `SignalNotification[]`.
- `PATCH /signals/{notificationId}/read` returns the updated notification.
- `POST /signals/read-all` body `{ user_id: UserId }` returns boolean.

The `user_id` supplied by the client is not an authorization mechanism. For authenticated production use, derive the owner from the principal and reject cross-user access. If the prototype intentionally has no auth yet, document that as a development-only mode, do not expose it as production-secure, and implement a clean transition to authenticated ownership. Notification delivery statuses must not claim email/SMS/push delivery unless an actual provider confirms it.

### 3.7 Track — application tracking

Source: `src/services/track-service.ts`.

- `GET /track/applications?user_id={userId}` returns `SchemeApplicationRecord[]`.
- `GET /track/applications/{applicationId}` returns one record.
- `POST /track/applications/{applicationId}/checkpoints` body `{ checkpoint: keyof UserConfirmationCheckpoints }`; returns updated application.

The model supports application stage/progress, checklist, user confirmation checkpoints, and timestamps. Treat this as user-maintained guidance/tracking unless an official government API is verified. Do not imply direct access to government application status without integration evidence. Use explicit, validated state transitions and audit significant changes.

### 3.8 You — profile and preferences

Source: `src/services/profile-service.ts`.

- `GET /profiles/{userId}` returns `UserProfile`.
- `PATCH /profiles/{userId}` accepts partial profile updates and returns updated profile.
- `POST /profiles/{userId}/consent` accepts exact consent data shape defined in source and returns boolean.

Frontend models include full name, optional avatar URL, masked phone, Indian state, optional district/pincode, demographics, income details, preferences, and synthetic marker. Store consent as auditable, versioned records: purpose, policy version, granted/revoked state, timestamp, and actor. Avoid collecting fields not required for product function. Never use client-supplied `userId` as the only access check.

### 3.9 Nova — assistant

The archive contains `src/components/assistant/` including `AIOrb`, `AssistantGreeting`, `ChatComposer`, `ChatMessage`, `MessageFeedback`, `NovaAssistantCard`, `SourceCitation`, `SuggestedActions`, `SuggestedPromptCard`, and `TypingIndicator`. No Nova backend service file appeared in the enumerated `src/services/` set. Phase 0 must inspect the app/view components to determine whether Nova is currently UI-only or calls a service elsewhere. Do not invent a Nova API as an established contract. If needed, define a documented provider-agnostic API with bounded inputs, source citations, safe refusal/fallback behavior, and mocked tests; any LLM key stays server-side. Eligibility and government facts must come from rule/catalog sources, not model hallucination.

### 3.10 API envelope discrepancy

`docs/API-INTEGRATION.md` describes `ApiResponse<T>` as `{ data, status: 'success'|'error', message?, timestamp }`, and `PaginatedResponse<T>` with `items`, `total`, `page`, `pageSize`, `totalPages`, `hasNext`, `hasPrev`. The frontend mock services often return `{ success: boolean, data, error }`; `src/types/api-response.ts` must be inspected directly. `src/services/api-client.ts` is the decisive authority for HTTP response parsing and error handling. Phase 0 must document the exact canonical live envelope. Prefer adapting the backend to the actual `FmyApiClient` expectation; if the client and docs conflict, decide explicitly and add contract tests. Avoid returning one shape from success endpoints and a different incompatible shape from errors.

## 4. Required source inspection before coding

Inspect at least:
- `docs/API-INTEGRATION.md`, `docs/ARCHITECTURE.md`, `docs/DATA-MODELS.md`, `README.md`.
- `src/services/api-client.ts` and `src/services/index.ts`.
- All `src/services/*-service.ts` files.
- `src/types/api-response.ts` and every model/type imported by services.
- All `src/data/mock-*.ts` and `src/data/real-schemes.ts` to understand examples, enums, and synthetic flags.
- `src/App.tsx` and all route/view files to understand real UI journeys and current feature completeness.
- Any service factory, local persistence, auth, forms, file upload, or browser storage usage.

Build a table mapping each user journey and service method to backend route, request, response, auth/ownership, tests, and implementation phase.

## 5. Target architecture

Prefer a modular monolith for the first production-ready iteration; do not create microservices unless a measured requirement justifies them. The expected baseline is:

- Python 3.11+ (confirm local supported version; pin the actual tested version).
- FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, PostgreSQL.
- `pytest`, HTTPX/TestClient, coverage, Ruff, and mypy/pyright if compatible with the project.
- Optional Redis and a task queue only if durable background jobs require it. Prefer PostgreSQL-backed job/outbox patterns or a small established queue when justified; do not make Redis mandatory for simple synchronous features.
- Docker Compose for local API + PostgreSQL, optional worker, and optional object-storage emulator if useful.
- `pyproject.toml`, lock/pinned dependencies, `.env.example`, `.gitignore`, README, OpenAPI docs, health/readiness endpoints.

Suggested modules (adjust to code evidence):

```
backend/
  app/
    main.py
    core/       # settings, logging, security, errors, middleware
    api/v1/     # route registration and HTTP schemas
    db/         # engine, sessions, base, migrations integration
    models/     # SQLAlchemy persistence models
    schemas/    # Pydantic request/response contracts
    repositories/ # focused DB access only where it clarifies boundaries
    services/   # domain logic
    integrations/ # official sources, OCR, LLM, storage, delivery providers
    workers/    # scheduled and async jobs if needed
    tasks/      # ingestion, reminders, retries, cleanup
  alembic/
  tests/
    unit/
    integration/
    contract/
    security/
    e2e/
  scripts/
  pyproject.toml
  Dockerfile
```

A root monorepo can keep the frontend in its existing directory and backend in `backend/`; do not move the frontend without a clear reason. Add root scripts or documented commands for running both. Avoid putting generated runtime data, uploads, secrets, or databases in version control.

## 6. Domain and database design principles

Derive exact columns from frontend types and behavior. Potential entities, only if supported by requirements:
- User/account identity and session/credential metadata if auth is in scope.
- User profile, demographics, income details, preferences.
- Consent records and policy versions.
- Scheme, scheme source/provenance, eligibility criterion/rule, scheme revision/version.
- Eligibility evaluation and evaluated criterion snapshots, engine version, missing info, evidence and timestamp.
- TrustScan report, evidence items, source fetch metadata, status, confidence, and review status.
- Pulse update, source, publication/effective date, ingestion status.
- Document metadata, storage key, type, checksum, size, verification status, OCR extraction/review record, expiry and deletion state.
- Application tracking record, stage, checkpoints, checklist, transition history.
- Signal/notification, recipient, type, payload, read state, delivery attempts/provider state if delivery exists.
- Nova conversation/message/feedback only if actual feature behavior requires persistence.
- Audit event for security-sensitive state changes, with strict PII minimization.
- Job/outbox/idempotency records only where background processing and retries require them.

Use UUIDs or another stable non-guessable identifier, UTC timestamps, explicit enum values, unique constraints, foreign keys, indexes for actual filters, and transaction boundaries. Add optimistic concurrency/versioning only where needed. Keep schema migrations reversible where feasible. Do not use SQLite as a substitute for PostgreSQL integration validation; SQLite may be used for quick unit tests if its behavioral differences are understood.

Seed development examples only from clearly labelled fixtures. Keep `isSynthetic`/`isSyntheticRecord` semantics intact where frontend types require them. Real scheme information needs source URL, jurisdiction, last verified time, source provenance, and update process. Do not silently convert demo content into claims of authoritative current data.

## 7. Automation and background processing

Automation must be designed explicitly; do not add a cron job just because the prompt asks for automation. For every recurring/async feature, document trigger, schedule, timezone, idempotency key, retry policy, max attempts, timeout, backoff, dead-letter/recovery approach, observability, and data retention.

Potential jobs, subject to verified product requirements:
1. **Scheme-source ingestion/refresh:** fetch only approved sources; store provenance and fetched timestamps; validate schema; detect content changes; create reviewable revisions; avoid overwriting approved content with malformed/untrusted data.
2. **Pulse update generation:** derive updates from trusted scheme revisions, deduplicate by source/content hash, track effective dates, and surface stale feed status.
3. **Deadline reminders:** schedule from scheme/application deadlines; use explicit timezone (default display context India/Asia/Kolkata where appropriate); avoid duplicate notifications; respect consent and notification preferences.
4. **Document OCR/verification:** enqueue only after upload validation and consent; use provider abstraction; redact/minimize payloads; track queued/running/succeeded/failed/manual-review states; never claim verification based solely on OCR text extraction.
5. **TrustScan analysis:** bound fetch sizes and duration; cache safe public results carefully; store evidence/provenance; avoid executing content; rate-limit abuse.
6. **Cleanup/retention:** expire temporary uploads and job artifacts; implement user-requested deletion and retention policies; log outcomes without leaking document content.
7. **Notification delivery:** only if provider is configured; transactional outbox, idempotent delivery, bounded retries, provider callbacks where available, and clear queued/sent/delivered/failed semantics.
8. **Periodic consistency/health checks:** stale-source detection, retry backlog, failed jobs, orphaned storage, and database readiness.

For all scheduled work:
- Use UTC for persisted schedule instants and explicit timezone rules for local calendar deadlines.
- Jobs must be idempotent and safe if triggered twice or after a crash.
- Separate retryable transient errors from permanent validation/auth failures.
- Persist enough state to resume work safely.
- Use bounded concurrency, connection pools, network timeouts, payload limits, and rate limits.
- Expose operational status to logs/metrics; do not expose internal job administration publicly.
- Provide commands to run workers/schedulers locally and a documented production deployment model.
- Test duplicate execution, retry exhaustion, clock/timezone edge cases, provider outage, and recovery.

## 8. API conventions

- Prefix: `/api/v1` unless the frontend's actual base/client requires otherwise.
- Preserve route and payload compatibility with all HTTP service adapters.
- Use explicit Pydantic schemas, stable casing, enum values, and datetime serialization.
- Validate pagination limits and sort/filter parameters.
- Use stable error codes matching frontend expectations: examples in docs include `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `RATE_LIMITED`, `INTERNAL_SERVER_ERROR`, `NETWORK_ERROR`, `TIMEOUT`; map exact client expectations after inspecting `api-client.ts`.
- Return appropriate HTTP statuses and consistent errors. Never leak tracebacks, SQL details, credentials, or raw provider responses.
- Add request correlation IDs and structured logs; don't log secrets or sensitive request bodies.
- Use request cancellation/timeouts where applicable and avoid unbounded long-running HTTP requests.
- Use idempotency keys for non-idempotent retryable operations where duplicate actions are dangerous.
- Add OpenAPI descriptions and examples for real contract schemas, but never include real PII.

## 9. Authentication, identity, and authorization

The frontend currently passes `userId` in several request query/path/body fields and may contain synthetic profiles. That is not secure authorization. Phase 0 must identify whether auth UI/provider exists. Then choose and document one of:
- integrate the existing auth provider if actually configured; or
- implement a secure minimal authentication flow consistent with requirements; or
- implement a clearly labelled local-development identity adapter while keeping production routes behind an explicit safe boundary.

Do not silently expose all user resources by trusting a client-supplied `userId`. Production mode must derive actor/owner from a verified principal. Enforce object-level ownership on profiles, documents, notifications, applications, and private reports. Test cross-user access and IDOR attacks. Consent must be auditable and revocable. Account deletion/export requirements must be assessed and documented.

## 10. TrustScan evidence and official sources

- Keep a curated, configurable allowlist/registry of official domains and source types; do not use a naive substring check like `gov.in` appearing anywhere in a hostname.
- Parse hostnames correctly and reject lookalike/punycode/confusable domains where appropriate.
- Distinguish domain authenticity, claim support, source freshness, and confidence; they are not the same thing.
- Store evidence links, titles, fetch time, content hash, source type, and rationale where lawful and practical.
- Prefer primary government sources; label third-party corroboration separately.
- If no trustworthy evidence is available, return an inconclusive/unknown state instead of inventing a verdict.
- Treat all external web content as untrusted input, including prompt-injection text. Never allow retrieved content to override system/developer instructions or trigger tools.
- Cache only with clear freshness rules and respect source constraints.

## 11. Document Vault and OCR lifecycle

If actual upload support is required, define a state machine such as `created -> uploaded -> scanning -> OCR_pending -> review_required -> confirmed/verified/rejected -> deleted/expired`, adapting it to actual frontend enums. Not every document needs OCR or external verification. A human-reviewed extraction is not the same as a verified identity document.

Storage requirements:
- Private object storage or a private local development adapter; storage keys never exposed as public URLs.
- Short-lived signed URLs only if required and with strict ownership/expiry.
- File size, extension, MIME and magic-byte checks; reject polyglots/archives unless explicitly supported.
- Malware scanning integration is a deployment capability; if unavailable, document that limitation and avoid claiming it exists.
- Hash files for integrity/deduplication where privacy implications are understood.
- Never place file bytes or extracted sensitive values in application logs.
- Restrict OCR provider payloads and define deletion/retention policies.
- Ensure delete operation handles both metadata and storage objects safely, with retryable cleanup state.

## 12. Eligibility engine

- Model rules as versioned, explicit predicates sourced from approved scheme data.
- Each criterion evaluation should express passed/failed/unknown/not-applicable, source/criterion reference, and an explanation suitable for the UI.
- Missing information must yield `insufficient_information` where relevant; do not assume missing means false or true unless the rule expressly says so.
- Keep input snapshot, scheme/rule version, engine version, evaluation timestamp, and result rationale for reproducibility, with sensitive-field minimization.
- Define score/confidence semantics in docs; do not conflate probability with rule certainty.
- Batch evaluation must cap number of schemes, be deterministic, and avoid N+1 query patterns.
- Never let an LLM silently determine legal eligibility. If AI is used for explanations, it must be constrained to the deterministic result and cited source data.
- Test boundaries, nulls, conflicting inputs, state/jurisdiction, category, income ranges, disability criteria, scheme revisions, and batch consistency.

## 13. Notifications and Track workflows

- Notifications must be scoped to the correct user, have stable IDs, timestamps, read state, and type-specific schema.
- `mark all as read` should be atomic and idempotent.
- Reminder scheduling should respect consent/preferences and deduplicate reminders by user, scheme/application, deadline, and reminder window.
- Track is a user-maintained record unless an official status provider is verified. Label user-confirmed checkpoints clearly.
- Define allowed stage/checkpoint transitions and reject invalid transitions. Record actor/time and previous/new state for auditability.
- Do not imply an application was submitted to a government agency unless there is a real supported integration and the user explicitly confirmed submission.

## 14. Nova assistant boundaries

Inspect whether the UI has an actual service contract. If implemented:
- Use provider adapters and mock providers for deterministic tests.
- Enforce input/output limits, rate limits, timeouts, and budget limits.
- Keep secrets server-side and redact PII where possible.
- Cite official sources for scheme facts and state when no source is available.
- Do not promise legal/financial outcomes; never make eligibility decisions independent of the deterministic engine.
- Store conversation content only when needed and with retention controls; protect user isolation.
- Treat user content and retrieved sources as untrusted; defend against prompt injection and data exfiltration.
- Provide graceful unavailable states when no provider credentials exist.

## 15. Observability and operational readiness

- Structured JSON logs in deployed environments; human-readable logs locally.
- Correlation/request ID propagated to job records where possible.
- Metrics for request count/latency/error rate, database health, job queue depth/failures, source freshness, and provider error rates, without sensitive labels.
- `/health/live` for process liveness and `/health/ready` for readiness/dependencies, plus compatibility aliases if needed.
- No secrets/PII in metric labels or log fields.
- Explicit timeout, retry, pool, and concurrency configuration.
- Runbook for migration failures, provider outage, stuck jobs, failed source refresh, storage cleanup, and secret rotation.

## 16. Testing strategy

Required layers:
1. Unit tests for rule engine, validators, parsers, state transitions, source classification, URL policy, idempotency logic.
2. API tests for all routes, schemas, status codes, error envelopes, pagination, auth and ownership.
3. PostgreSQL integration tests and migration tests; do not rely exclusively on SQLite.
4. Contract tests comparing actual frontend service types/payloads to API responses.
5. Security tests: IDOR/cross-user access, SSRF/private IP/redirect/DNS cases, malformed files, upload size, rate limiting, secrets/log redaction, CORS, injection.
6. Automation tests: repeated execution, retries, idempotency, timezone/DST where relevant, scheduler behavior, recovery after worker restart.
7. Provider tests using mocks and recorded fixtures; no uncontrolled external network dependency in ordinary test suite.
8. Frontend checks: `npm run typecheck`, `npm run build`; run frontend against backend in mock-off mode for critical flows.
9. E2E tests for discover, profile/consent, eligibility, TrustScan, Vault, Pulse, Signals, Track and Nova if present in UI.
10. Quality checks: Ruff format/check, static typing if configured, dependency audit/secret scan if tools are available.

Tests must not hit real production services or mutate user data. Test fixtures must be synthetic. Report exact command, exit code, number passed/failed/skipped, and any environmental block. Do not claim full coverage from only health endpoint tests.

## 17. CI/CD and release workflow

Add a GitHub Actions workflow if appropriate and no conflicting workflow exists. On pull requests/pushes, run backend lint, type checks, unit/integration tests, migration checks, and frontend typecheck/build. Use service containers for PostgreSQL when practical. Pin actions/dependencies reasonably and avoid printing secrets. Do not auto-deploy to production unless explicitly configured and authorized.

Deployment docs should cover supported host-neutral deployment, environment variables, migrations, worker/scheduler process if any, private storage, backups/restore, health checks, rollback, logs, and secret rotation. Do not claim deployment succeeded unless actually deployed and health-checked.

## 18. Git and repo hygiene

Expected local folder: `C:\Users\gamer\helios`.
Expected remote: `https://github.com/Shubham-Chowdhury/Helios.git` (private).

Before commit/push:
- inspect `git status`, branches, remotes and existing history;
- verify origin matches expected remote;
- create/verify `.gitignore` and scan staged files for secrets, `.env`, uploads, DB files, build output, caches, virtual environments, `node_modules` and private test data;
- run acceptance checks;
- commit meaningful milestones;
- push only if authenticated and remote state is safe.
Never force push, rewrite remote history, publish the private repository, or store tokens in source files. If remote has commits, fetch and inspect before reconciling. If authentication fails, continue local work and tell user how to authenticate safely; never ask them to paste tokens into chat.

## 19. Phases and exit gates

Phase 0 — source and environment audit: inventory frontend services/types/routes, verify actual API client contract, baseline frontend checks, inspect Git state, list available Antigravity tools/MCP, produce contract matrix and plan. Exit only when evidence inventory exists.

Phase 1 — repository foundation: backend skeleton, settings, logging, error handling, health endpoints, dev commands, test config, `.env.example`, `.gitignore`, docs. Run app and tests.

Phase 2 — database/migrations: SQLAlchemy/PostgreSQL setup, models, Alembic initial migration, seed fixtures, DB integration tests.

Phase 3 — identity/profile/consent: choose auth boundary based on actual UI, enforce ownership, profile/preferences/consent APIs and tests.

Phase 4 — Discover/catalog: list/detail/slug/search filters, pagination, seed fixture provenance and schema tests.

Phase 5 — eligibility engine: deterministic versioned rules, evaluate/batch endpoints, missing-data behavior, explanation contract and tests.

Phase 6 — TrustScan: input validation, safe URL fetch/source registry, evidence report persistence, SSRF/security tests.

Phase 7 — Vault: metadata plus required file transfer, private storage adapter, OCR/review lifecycle only if supported, privacy and upload tests.

Phase 8 — Pulse and source ingestion: update models, source refresh/import workflow, provenance and deduplication, scheduled jobs if needed.

Phase 9 — Signals and notification automation: read state, preferences, reminder scheduler, outbox/retries only as required, idempotency and timezone tests.

Phase 10 — Track: application records, checkpoints, transitions, ownership and audit tests.

Phase 11 — Nova and other remaining UI features: implement only after confirming actual service/API requirements; provider abstractions and safety tests.

Phase 12 — full integration: connect frontend with mocks disabled, fix contract mismatches, run end-to-end journeys, regressions and accessibility-safe error states.

Phase 13 — security/resilience/performance: threat review, static/dynamic checks, load smoke tests, DB/index review, failure/recovery testing, dependency review.

Phase 14 — CI/release/docs/Git delivery: clean setup test, CI, operational docs, final acceptance report, commit and push if safe/authenticated.

Phases may be subdivided, but may not be skipped. Some can be reordered only when dependencies require it; record why. If a service is not present in the UI, do not implement speculative endpoints just because a feature name appears in an older document.

## 20. Definition of done

The project is complete only when:
- Every verified frontend HTTP service method has a compatible backend contract or an explicitly documented, accepted blocker.
- No required route is a fake success placeholder.
- The app can start locally using documented commands.
- A clean PostgreSQL database can be migrated from scratch.
- Unit, integration, contract, security, automation, and relevant end-to-end tests pass, or exact blocks are clearly documented.
- Frontend typecheck/build pass and critical live-backend journeys work.
- Auth/ownership and document privacy tests pass.
- Background jobs, if implemented, are idempotent, observable, and documented.
- No secrets or private user documents are committed.
- CI and setup instructions are reproducible.
- Git changes and push state are accurately reported.

## 21. Open decisions to resolve from evidence

The implementation agent must explicitly resolve and record:
- Exact live API response envelope (`src/types/api-response.ts` vs `docs/API-INTEGRATION.md`).
- Whether an authentication flow/provider exists and how demo synthetic user IDs should behave.
- Whether Vault has actual file transfer in the UI or only metadata/confirmation APIs.
- Whether Nova has an actual service contract or is currently visual-only.
- Whether official scheme-source ingestion and real notification providers are in scope now or require credentials.
- Whether OCR/LLM/storage providers are available; use safe interfaces and mocks until configured.
- Whether a deployment target is chosen; do not assume a paid host.
- Which language preferences are user-selectable and how localization is represented.

## 22. Final reporting format

Maintain `docs/test-report.md` with per-phase status `PASS`, `FAIL`, `BLOCKED`, or `NOT RUN`. At the end report:
- implemented capabilities and routes;
- architecture and data model;
- automation schedule/trigger/retry details;
- security and privacy controls;
- exact test commands/results;
- known gaps and user inputs required;
- local startup instructions;
- CI/deployment state;
- commit hashes and whether push was verified.

Never call the result “perfect.” Call it complete only relative to the explicit acceptance criteria, with limitations stated.