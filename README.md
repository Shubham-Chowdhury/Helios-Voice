<div align="center">

# Helios-Voice — Find My Yojna

### Voice-First Citizen Welfare Discovery, Deterministic Eligibility & Application Tracking Platform

[![Live Demo](https://img.shields.io/badge/Live-helios--voice--web.onrender.com-000000?style=for-the-badge&logo=render&logoColor=white)](https://helios-voice-web.onrender.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?style=for-the-badge)](https://www.sqlalchemy.org)
[![Voice AI](https://img.shields.io/badge/Voice--First-Speech_UI-8B5CF6?style=for-the-badge)](#voice-first-experience)

*Combines a voice-first multilingual React + TypeScript interface (**Find My Yojna**) with a modular FastAPI backend (**Helios Core**) for deterministic welfare eligibility, scam-link forensics, and grounded AI assistance.*

[Live App](https://helios-voice-web.onrender.com/) · [API Docs](https://helios-voice-api.onrender.com/docs) · [Voice-First Experience](#voice-first-experience) · [Architecture](#architecture) · [Core Domains](#core-domains) · [Quick Start](#quick-start)

</div>

---

## Overview

**Helios-Voice** is a voice-first, citizen-centric government welfare discovery, eligibility evaluation, and application tracking platform built for Indian public digital infrastructure. It lets citizens speak naturally to discover Central and State schemes, confirm profile details, verify `.gov.in`/`.nic.in` portals, and track applications—backed by deterministic rules and auditable citations.

---

## Voice-First Experience

- **Interactive Voice Orb & Live Transcript:** Real-time speech recognition (`speech-recognition.ts`), speech synthesis (`speech-synthesis.ts`), and automatic language detection (`language-detector.ts`) with accessible fallback controls.
- **Voice Profile Normalization:** Converts spoken demographic details into structured profile updates with explicit user confirmation (`ProfileConfirmationCard`, `ProfileEditorCard`).
- **Contextual Voice Cards:** Surfaces interactive scheme announcements, eligibility checklists, consent-gated document uploads, and application tracking cards directly inside the conversational flow.

---

## Architecture

```mermaid
flowchart LR
    UI["Find My Yojna (React 18 + TS)<br/>Voice Orb · Speech · Contextual Cards"] --> API["Helios Core (FastAPI)<br/>/api/v1/*"]
    API --> ENG["Deterministic Engines<br/>Matching · TrustScan · Vault · Track"]
    API --> NOVA["Nova Welfare AI & RAG<br/>Hybrid Retrieval · .gov.in Citations"]
    ENG --> DB["Async SQLAlchemy 2.0<br/>PostgreSQL / SQLite"]
    NOVA --> DB
```

```text
Helios-Voice/
├── backend/                   # Helios Core (FastAPI Modular Monolith)
│   ├── alembic/               # Async SQLAlchemy 2.0 migrations
│   ├── app/
│   │   ├── api/v1/endpoints/  # health, profiles, schemes, matching, trust_scan,
│   │   │                      # vault, pulse, signals, track, nova, pipeline, admin_knowledge
│   │   ├── core/              # Config, security, logging & error handlers
│   │   ├── db/                # Async session factory, declarative models & fixtures
│   │   ├── models/            # SQLAlchemy 2.0 ORM models
│   │   ├── schemas/           # Pydantic v2 domain contracts
│   │   └── services/          # Eligibility, RAG, security & ingestion services
│   ├── tests/                 # Automated backend unit & integration tests
│   └── Dockerfile
├── find-my-yojna/             # Voice-First Citizen Web App (React 18 + Vite + TS)
│   ├── src/
│   │   ├── components/        # VoiceOrb, TranscriptCard, Contextual Cards & UI primitives
│   │   ├── services/          # Production API & mock adapters
│   │   ├── hooks/ & utils/    # Voice assistant hooks, profile normalizer & validators
│   │   └── voice/             # Speech recognition, synthesis & language detection
├── docs/                      # Architecture, contracts, security & QA reports
├── scripts/                   # Catalog export & ingestion scripts
├── render.yaml                # Render Blueprint (API + Static Web)
└── docker-compose.yml         # Local FastAPI + PostgreSQL 16 stack
```

---

## Core Domains

| Domain | Endpoint / Module | Capability |
| :--- | :--- | :--- |
| **Discover** | `schemes.py` | Central & State scheme catalog with category, state, and full-text search |
| **Match** | `matching.py` | 100% deterministic, explainable demographic eligibility with missing-fact discovery |
| **TrustScan** | `trust_scan.py` | `.gov.in` / `.nic.in` portal verification with multi-layer SSRF protection |
| **Vault** | `vault.py` | Document metadata management, Aadhaar masking & consent-gated attribute confirmation |
| **Pulse & Signals** | `pulse.py`, `signals.py` | Gazette revision ingestion, deduplication & citizen alert inbox with IDOR protection |
| **Track** | `track.py` | Step-by-step application guidance, milestones & confirmation checkpoints |
| **Nova AI** | `nova.py` | Grounded RAG welfare assistant (dense + lexical RRF) with `.gov.in`/`.nic.in` citations & safety guardrails |

---

## Quick Start

### Prerequisites
- **Python 3.11+**
- **Node.js 20+** and `npm`
- **Docker & Docker Compose** *(optional, for PostgreSQL)*

### 1. Backend (`Helios Core`)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt

alembic upgrade head
python scripts/seed_data.py
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- **API Base:** `http://localhost:8000/api/v1`
- **Swagger Docs:** `http://localhost:8000/docs`

### 2. Frontend (`Find My Yojna`)

```powershell
cd find-my-yojna
npm ci
copy .env.example .env.local
npm run typecheck
npm run dev
```

---

## Verification

```powershell
# Backend tests
cd backend
pytest -q

# Frontend typecheck & tests
cd find-my-yojna
npm run typecheck
npm test
```
