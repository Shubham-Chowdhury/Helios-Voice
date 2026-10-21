# Helios — Find My Yojna (Citizen Welfare Platform)

[![Helios CI](https://github.com/Shubham-Chowdhury/Helios/actions/workflows/ci.yml/badge.svg)](https://github.com/Shubham-Chowdhury/Helios/actions/workflows/ci.yml)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.12%20%7C%203.13-3776AB.svg?logo=python&logoColor=white)](https://www.python.org)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00.svg)](https://www.sqlalchemy.org)

**Helios** is a high-assurance, citizen-centric government welfare scheme discovery, eligibility evaluation, and application tracking platform designed for Indian public digital infrastructure.

It pairs a modern React + TypeScript frontend (**Find My Yojna**) with a high-performance, modular monolith FastAPI backend (**Helios Core**).

---

## 🏛️ Platform Architecture & Feature Domains

```text
helios/
├── backend/                   # Helios Core (FastAPI Modular Monolith)
│   ├── alembic/               # Database migrations (async SQLAlchemy 2.0)
│   ├── app/
│   │   ├── api/v1/endpoints/  # Domain REST controllers
│   │   │   ├── health.py      # Kubernetes liveness & readiness probes
│   │   │   ├── profiles.py    # Identity, demographics & DPDP consent records
│   │   │   ├── schemes.py     # Scheme catalog, filtering, All-India rules
│   │   │   ├── matching.py    # Deterministic demographic eligibility engine
│   │   │   ├── trust_scan.py  # Forensic verification & multi-layer SSRF defense
│   │   │   ├── vault.py       # Encrypted document vault & metadata extraction
│   │   │   ├── pulse.py       # Gazette revision ingestion & deduplication
│   │   │   ├── signals.py     # Citizen notifications & unread tracking
│   │   │   ├── track.py       # Application milestone guidance & checkpoints
│   │   │   └── nova.py        # Welfare AI assistant with strict safety boundaries
│   │   ├── core/              # Config, security, logging, error wrappers
│   │   ├── db/                # Session factory, declarative models, fixtures
│   │   ├── models/            # SQLAlchemy 2.0 ORM persistence models
│   │   ├── schemas/           # Pydantic v2 domain input/output schemas
│   │   └── services/          # Business logic & threat validation services
│   ├── tests/                 # 75 automated unit & integration tests
│   ├── Dockerfile             # Production container definition
│   └── requirements.txt
├── find-my-yojna/             # Citizen Web Application (React + Vite + TS)
│   ├── src/
│   │   ├── components/        # Accessible UI primitives & design tokens
│   │   ├── services/          # HTTP production & mock development adapters
│   │   └── types/             # Domain TypeScript interfaces & contracts
├── docs/                      # Contract matrices, security audit & test reports
├── .github/workflows/ci.yml   # Multi-stage CI workflow
└── docker-compose.yml         # Containerized local dev stack (FastAPI + Postgres)
```

### Core Features

1. **Discover (Scheme Catalog):** Unified search across Central and State government schemes with category, state filtering, and full-text search.
2. **Match (Eligibility Engine):** 100% deterministic, explainable evaluation of citizen demographic profiles against scheme rules with detailed missing information discovery.
3. **TrustScan (Scam & Fake Portal Defense):** Domain forensics for `.gov.in`/`.nic.in` authentic portals with hard SSRF validation protecting against private/cloud network probes.
4. **Vault (Document Management):** Safe metadata tracking of citizen certificates, Aadhaar masking, and user attribute confirmation.
5. **Pulse (Policy & Scheme Updates):** Real-time monitoring of scheme amendments, deadline extensions, and gazette notices with deduplicated ingestion.
6. **Signals (Notifications):** Citizen alert inbox with unread tracking, atomic mark-read operations, and strict multi-tenant IDOR protection.
7. **Track (Application Guidance):** Step-by-step application progress, officer review remarks, and citizen confirmation checkpoints.
8. **Nova (Welfare Assistant & RAG Pipeline):** Grounded AI assistant answering citizen welfare questions using dense semantic embeddings + lexical keyword hybrid retrieval (RRF) over multi-source official government catalogs (`myScheme`, `India.gov.in`, `National Scholarship Portal`, `data.gov.in`). Features verifiable `.gov.in`/`.nic.in` citations and hard safety boundaries (prompt injection refusal, illegal bypass rejection, and zero hallucinated claims). Eligibility decisions remain strictly in the deterministic engine.

---

## 🚀 Quickstart

### Prerequisites

- **Python 3.12+**
- **Node.js 20+** and `npm`
- **Docker & Docker Compose** (optional, for containerized database)

### Backend Setup

```bash
# 1. Navigate to backend directory
cd backend

# 2. Create and activate a Python virtual environment
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt
pip install pytest pytest-asyncio pytest-cov ruff httpx

# 4. Run database migrations
alembic upgrade head

# 5. Seed initial fixtures (schemes, profiles, applications, updates)
python scripts/seed_data.py

# 6. Start development server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Backend API will be accessible at:
- **Base URL:** `http://localhost:8000/api/v1`
- **Interactive Swagger Docs:** `http://localhost:8000/docs`
- **Liveness Probe:** `http://localhost:8000/api/v1/health/live`
- **Readiness Probe:** `http://localhost:8000/api/v1/health/ready`

### Frontend Setup

```bash
# 1. Navigate to frontend directory
cd find-my-yojna

# 2. Install dependencies
npm ci

# 3. Configure environment (points to local FastAPI backend)
cp .env.example .env.local

# 4. Run TypeScript checks
npm run typecheck

# 5. Launch Vite dev server
npm run dev
```

Frontend will run at `http://localhost:5173`.

---

## 🧪 Testing & Quality Gates

The backend includes a comprehensive automated test suite with **75 unit and integration tests** ensuring regression freedom, contract compatibility, and vulnerability resistance.

```bash
cd backend

# Run linting
ruff check .

# Run all test suites
pytest -v --tb=short
```

### Test Suite Breakdown

- **`test_health.py`**: Liveness and readiness probe contracts.
- **`test_profiles.py`**: Profile retrieval, demographic updates, consent recording, and IDOR negative tests.
- **`test_schemes.py`**: Scheme catalog filtering, pagination, "All India" logic, and search.
- **`test_matching.py`**: Deterministic rule evaluation, demographic boundary tests, and missing requirement discovery.
- **`test_trust_scan.py`**: Multi-layer SSRF validator (loopback, RFC 1918, AWS metadata, non-HTTP) and domain forensics.
- **`test_vault.py`**: Document metadata, extracted field confirmations, and privacy enforcement.
- **`test_pulse.py`**: Scheme revision retrieval and deduplication.
- **`test_signals.py`**: Notification listing, unread filtering, and atomic mark-all-read.
- **`test_track.py`**: Application timeline inspection and user checkpoint confirmations.
- **`test_nova.py`**: AI safety boundaries (illegal bypass, legal representation, monetary guarantees).
- **`test_rag_pipeline.py`**: Semantic chunking, SHA-256 deduplication, version increments, hybrid RRF retrieval, prompt injection defense, unsupported claim graceful refusal, and RAG REST endpoints.
- **`test_security_resilience.py`**: OWASP security headers, X-Request-ID propagation, and SQLi resilience.

---

## 🔒 Security Architecture

Detailed security design and evaluation is documented in [`docs/security-audit.md`](docs/security-audit.md):
- **SSRF Defense:** Prevents server-side requests to localhost, RFC 1918 private subnets, link-local addresses, and cloud instance metadata (`169.254.169.254`).
- **IDOR Defense:** Strict multi-tenant authorization verifies resource ownership on all citizen data operations.
- **SQL Injection Prevention:** 100% parameterized queries via SQLAlchemy 2.0 ORM; zero string interpolation.
- **OWASP Security Headers:** Universal `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
- **Envelope Consistency:** Universal `{ success: bool, data: T | null, error: ApiError | null }` envelope with error masking on all 4xx/5xx responses.

---

## 📜 Documentation

- [`docs/rag-implementation-audit.md`](docs/rag-implementation-audit.md): Comprehensive audit of previous vs production RAG implementation, adapters, vectors, and guardrails.
- [`docs/frontend-contract-matrix.md`](docs/frontend-contract-matrix.md): Exhaustive contract audit between frontend TypeScript services and FastAPI endpoints.
- [`docs/security-audit.md`](docs/security-audit.md): Full threat modeling, SSRF, IDOR, and OWASP evaluation.
- [`docs/decision-log.md`](docs/decision-log.md): Architecture decision records (ADRs) across all phases.
- [`docs/test-report.md`](docs/test-report.md): Execution records for all phase quality gates.
- [`docs/tool-availability.md`](docs/tool-availability.md): Tool and MCP environment discovery notes.
