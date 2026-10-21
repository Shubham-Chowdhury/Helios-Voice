# Find My Yojna — Frontend Foundation & UI Component Library

> **Find My Yojna** is an AI-powered government welfare scheme discovery, eligibility matching, and citizen assistance platform built for India.

---

## 1. Product Identity & Design System

- **Product Name:** **Find My Yojna**
- **AI Assistant:** **Nova** (represented by a 3D celestial orb with a planetary ring)
- **Core Features:**
  - 🧭 **Discover:** Comprehensive welfare scheme catalog (Central & State).
  - 🛡️ **Match:** Deterministic citizen eligibility engine across 4 canonical states.
  - ✅ **TrustScan:** Anti-fraud & fake news fact-checking for government notices and claims.
  - 📈 **Pulse:** Real-time amendments, policy notifications, and scheme updates.
  - 📁 **Vault:** Encrypted citizen document locker with OCR review.
  - 🔔 **Signals:** Proactive notifications, deadline reminders, and alerts.
  - 📊 **Track:** End-to-end multi-stage application status tracker.
  - 👤 **You:** Multi-lingual profile, privacy consent, and preferences.

### Visual Aesthetic (UI Reference Board)
- **Color Palette:** Merino cream (`#F5EEDD`), Rock Blue (`#84B3CE`), Venice Blue (`#16587B`), and white surfaces.
- **Glassmorphism:** Multi-layered translucent panels with `backdrop-filter: blur(16px)` and delicate borders (`rgba(255, 255, 255, 0.6)`).
- **Geometry:** Smooth curvatures (`12px` to `24px` radius) and circular pill buttons (`9999px`).
- **Typography:** Plus Jakarta Sans for English headings and body copy; Noto Sans Devanagari for Hindi.
- **Reduced Motion:** Automatic fallback via `prefers-reduced-motion` media queries.

---

## 2. Architecture & Directory Layout

```
Find MY Yojna/
├── index.html                   # HTML entry with Google Fonts & global stylesheet link
├── vite.config.ts               # Vite configuration with @ path alias
├── tsconfig.json                # TypeScript strict configuration
├── package.json                 # Core dependencies (React 18, Vite, TypeScript)
├── docs/                        # Comprehensive architectural documentation
│   ├── ARCHITECTURE.md          # Multi-layered decoupled system design
│   ├── BRAND-NAMING.md          # Product naming & terminology audit
│   ├── DESIGN-TOKENS.md         # Design token dictionary (--fmy-* & --hs-* bridge)
│   ├── ANIMATIONS.md            # Keyframes, durations, and Nova orb states
│   ├── API-INTEGRATION.md       # FastAPI contracts, error envelopes, and mock toggle
│   ├── DATA-MODELS.md           # Strongly-typed domain models & state taxonomies
│   └── COMPONENTS.md            # UI component library inventory & prop contracts
├── src/
│   ├── index.ts                 # Master barrel export
│   ├── constants/               # Feature catalogs, brand constants, states
│   ├── types/                   # Domain schemas (YojnaScheme, UserProfile, etc.)
│   ├── styles/                  # CSS token architecture & themes
│   │   ├── tokens.css           # Primitive tokens (--fmy-*) and --hs-* compatibility bridge
│   │   ├── themes.css           # Semantic theme tokens
│   │   ├── typography.css       # Plus Jakarta Sans & Noto Sans Devanagari
│   │   ├── globals.css          # Reset, mobile safe-areas, focus rings
│   │   ├── utilities.css        # Glassmorphism and layout helpers
│   │   ├── components.css       # Consolidated styles for cards, controls, alerts, and orbs
│   │   └── index.css            # Master stylesheet
│   ├── animations/              # CSS Keyframes, presets, and motion tokens
│   ├── lib/                     # Formatters (currency, date, size), validators, cn()
│   ├── hooks/                   # useReducedMotion, useDebounce, useMediaQuery, useOnlineStatus
│   ├── data/                    # Synthetic demonstration datasets (isSyntheticRecord)
│   ├── services/                # API client, HTTP services (FastAPI), and mock adapters
│   └── components/              # Merged UI component library
│       ├── ui/                  # Primitives (Button, Modal, Input, Badge, etc.)
│       ├── assistant/           # Nova AI Orb, Chat, Greeting, Suggested Prompts
│       ├── schemes/             # SchemeCard, FeatureCard, EligibilityHero, InfoCard
│       ├── verification/        # TrustScan verification input, verdicts, and evidence
│       ├── documents/           # Vault upload zone, document cards, OCR review
│       ├── notifications/       # Signals alerts and notifications
│       ├── applications/        # Track progress stepper and checklists
│       ├── profile/             # Profile summary, language selector, consent
│       └── navigation/          # Header, FeatureNav pill, breadcrumbs, footer
```

---

## 3. Quickstart & Commands

### Prerequisites
- Node.js 18+
- npm

### Development
```bash
# Install dependencies
npm install

# Start Vite development server
npm run dev

# Run TypeScript typecheck
npm run typecheck

# Build optimized production bundle
npm run build
```

---

## 4. API & Backend Integration

Find My Yojna includes an interface-driven service layer tailored for a **Python / FastAPI** backend.

### Switching Between Mock and Live Backend
Control the data source using the `VITE_FMY_USE_MOCK` environment variable:

```bash
# In .env or .env.local:
VITE_FMY_API_BASE_URL=http://localhost:8000/api/v1
VITE_FMY_USE_MOCK=false
```

When `VITE_FMY_USE_MOCK=true` (or unconfigured in dev), the application uses synthetic demonstration datasets with realistic network latency simulation.

---

## 5. Token Compatibility Bridge

To maintain zero-overhead compatibility between foundation design tokens and Codex-generated components, `src/styles/tokens.css` maps every `--hs-*` variable directly to its canonical `--fmy-*` token:

```css
:root {
  /* Canonical Foundation Tokens */
  --fmy-brand-primary: #16587B;
  --fmy-brand-secondary: #84B3CE;
  --fmy-bg-canvas: #F5EEDD;
  --fmy-radius-xl: 20px;
  --fmy-glass-blur: 16px;

  /* Codex Component Library Compatibility Aliases */
  --hs-color-primary: var(--fmy-brand-primary);
  --hs-radius-xl: var(--fmy-radius-xl);
  --hs-glass-blur: var(--fmy-glass-blur);
}
```

---

## 6. Verification & Quality Assurance

- **TypeScript:** Strict typechecking (`tsc --noEmit`) passes with 0 errors.
- **Build:** Vite production bundle generates clean CSS/JS with 0 warnings.
- **Accessibility:** Meets WCAG 2.1 AA standards for color contrast, keyboard navigation, and `prefers-reduced-motion`.
- **Data Privacy:** All demonstration data is strictly marked `isSyntheticRecord: true` with zero unredacted national identifiers.
