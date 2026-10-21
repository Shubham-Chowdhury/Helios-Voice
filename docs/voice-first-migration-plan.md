# Helios — Voice-First Architecture & Migration Specification

## 1. Executive Summary & Audit Baseline

- **Workspace**: `c:\Users\gamer\Desktop\helios-voice` (isolated Git repository `Shubham-Chowdhury/Helios-Voice`, branch `main`).
- **Original Project Protection**: `C:\Users\gamer\helios` is strictly preserved and never touched.
- **Backend Baseline**: FastAPI backend located in `backend/`, with 83/83 unit/integration tests passing against `backend/helios_dev.db`.
- **Frontend Baseline**: React 18 + TypeScript + Vite in `find-my-yojna/`. `typecheck` and `build` passing with 0 errors.
- **Design Transformation**: Shift from legacy 5-tab dashboard model to a pure Voice-First Conversational UI centered around an interactive animated AI Voice Orb, conversational state machine, contextual results, and fallback text/audio controls.

---

## 2. Gated Implementation Phases

| Phase | Title | Quality Gate / Acceptance Criteria |
|---|---|---|
| **Phase 0** | Audit, isolation & migration plan | Environment verified, tests passing, architecture spec recorded. |
| **Phase 1** | Voice-first UI & State Machine | Single-screen conversational UI; state machine (Welcome, Lang, Profile, Docs, Needs, Results); animated voice orb with state reflection; text fallback. |
| **Phase 2** | Voice I/O & Language Detection | Web Speech API integration (SpeechRecognition & SpeechSynthesis); Hindi & English support; code-switching handling; autoplay unlock fallback; audio toggle. |
| **Phase 3** | Conversational Profile & Document Flow | One-question-at-a-time profile builder (resumable/skippable); consent-based document upload with client validation, OCR attribute extraction preview & confirm/delete. |
| **Phase 4** | Curated 50+ Scheme Catalog | 50+ verifiable Indian government schemes across 10 categories with authentic .gov.in sources, structured eligibility rules, DBT benefits, required documents, and content hashes. |
| **Phase 5** | RAG Pipeline Grounding | Grounded answer generation using HybridRetriever and DeterministicSemanticEmbedder; evidence citations; refusal on unsupported claims; prompt injection defenses. |
| **Phase 6** | Deterministic Eligibility & Recommendations | Profile-to-scheme evaluation engine; distinction between eligible, potentially eligible, ineligible, and insufficient info; snapshot persistence. |
| **Phase 7** | Contextual Rendering & Voice Commands | Rendering only contextual cards (Scheme cards, Document checklists, Track status, Profile updates) in response to spoken or typed user intents. |
| **Phase 8** | Security, Privacy, Resilience & A11y | SSRF protection, IDOR isolation, zero credentials exposed, WCAG keyboard accessibility, screen-reader labels, low-bandwidth resilience. |
| **Phase 9** | Comprehensive Testing & Production Build | Full backend test suite passing, frontend typecheck & production build clean, end-to-end user journey verified. |
| **Phase 10** | Documentation & Handover | Setup instructions, catalog inventory report, RAG evaluation report, and final release summary. |

---

## 3. Conversational State Machine Specification

```mermaid
stateDiagram-v2
    [*] --> StageA_Welcome
    StageA_Welcome --> StageB_LanguageDetection: Utterance / Selection
    StageB_LanguageDetection --> StageC_ProfileBuilder: Language Confirmed (hi/en)
    StageC_ProfileBuilder --> StageD_DocumentConsent: Demographics Gathered (or Skipped)
    StageD_DocumentConsent --> StageE_NeedsQuery: Documents Uploaded or Bypassed
    StageE_NeedsQuery --> StageF_ActiveAssistant: Intent Extracted
    StageF_ActiveAssistant --> ContextualCards: Query Schemes / Status / Checklists
    ContextualCards --> StageF_ActiveAssistant: Follow-up Voice / Text
```

- **Stage A — Welcome**: Dual greeting in Hindi ("नमस्ते! सरकारी योजनाओं और लाभों को ढूँढने में मैं आपकी मदद कर सकता हूँ।") and English. If autoplay is blocked by browser policies, show explicit "Tap to begin / शुरू करें" control.
- **Stage B — Detect Language**: Automatic language detection from speech transcript or explicit selection button. Retains original transcript, sets UI & TTS speech language.
- **Stage C — Conversational Profile**: Single questions (State, Age, Occupation, Income, Education, Category). Allows Skip, Pause, Resume, or Edit.
- **Stage D — Responsible Document Request**: Consent notice, file type/size limits, mock extraction preview, user verification/rejection. Optional: scheme exploration does NOT require documents.
- **Stage E — Needs Elicitation**: "What do you do, and what kind of government scheme or assistance are you looking for?"
- **Stage F — Assistant & Contextual Cards**: Live voice orb, real-time transcription, audio TTS playback, contextual scheme cards, application tracking, official URLs.
