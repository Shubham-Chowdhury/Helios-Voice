# Find My Yojna — Brand Identity & Naming System

## 1. Product Overview

**Product Name:** Find My Yojna  
**Short Form / Monogram:** FMY  
**Internal Prefix:** `fmy` (e.g. CSS custom properties `--fmy-*`, class names `.fmy-*`)  
**Product Tagline:** AI-Powered Government Welfare Scheme Discovery & Assistance  

> [!IMPORTANT]
> The product is strictly named **Find My Yojna**. Do not rename or refer to this product as *HaqSetu AI*.

---

## 2. AI Assistant Identity: Nova

**Assistant Name:** Nova  
**Role:** Citizen Welfare Navigator & Autonomous Scheme Assistant  
**Recommended Icon Identifier:** `sparkles` (Lucide)  
**Visual Motif:** Soft lavender-to-powder-blue luminous orb with subtle float and breathing glow micro-animations.  
**Tone of Voice:** Empathetic, respectful, clear, objective, protective of citizen privacy, and transparent regarding eligibility confidence.

---

## 3. Core Feature Naming Architecture

Use these canonical names consistently across UI labels, documentation, service contracts, and mock datasets:

| Feature Name | Role & Scope | Recommended Lucide Icon | CSS / Token Accent |
|---|---|---|---|
| **Discover** | Government scheme discovery across Central, State, and Joint welfare programs. | `compass` | `--fmy-brand-primary` (Lavender) |
| **Match** | Multi-criteria dynamic eligibility scoring with transparent criteria reasons and missing information prompts. | `scan-check` | `--fmy-color-emerald-500` (Success/Match) |
| **TrustScan** | Independent verification engine protecting citizens against impersonation, fee solicitation, and fraudulent links. | `shield-check` | `--fmy-color-sky-500` (Verification) |
| **Pulse** | Real-time monitoring of scheme updates, criteria revisions, deadline extensions, and portal migrations. | `activity` | `--fmy-color-indigo-500` (Pulse) |
| **Vault** | Encrypted citizen document organization with extraction, confirmation, and readiness tracking. | `files` | `--fmy-brand-secondary` (Sky/Blue) |
| **Signals** | Actionable notifications, approaching deadline alerts, status milestones, and security advisories. | `bell` | `--fmy-color-amber-500` (Alerts) |
| **Track** | Guided application workflow through submission checkpoints and DBT disbursement milestones. | `route` | `--fmy-color-lavender-600` (Journey) |
| **You** | Citizen profile, demographic context, language preferences, and explicit privacy consents. | `user-round` | `--fmy-brand-primary` (Citizen) |

---

## 4. UI Reference & Visual Philosophy

- **Color Palette:** Soft lavender (`#8B5CF6`, `#7C3AED`, tints `#EDE9FE`, `#F5F3FF`), powder blue (`#38BDF8`, `#0284C7`, tints `#E0F2FE`), pure white surfaces, and slate neutrals (`#0F172A` down to `#F8FAFC`).
- **Surfaces & Glassmorphism:** Translucent glass cards (`background: rgba(255, 255, 255, 0.78); backdrop-filter: blur(16px);`) with subtle gradient borders.
- **Shapes:** Generously rounded corners (`--fmy-radius-xl: 20px`, `--fmy-radius-2xl: 24px`, `--fmy-radius-full: 9999px`).
- **Shadows:** Restrained, soft, lavender-tinted ambient shadows (`0 4px 12px rgba(139, 92, 246, 0.06)`).
- **Typography:** Outfit for headings and display headers; Inter for crisp, accessible UI labels and scheme details.

---

## 5. Strict Privacy & Ethical Rules

1. **No Sensitive Identifiers:** Never solicit, store, or process Aadhaar numbers, bank account numbers, IFSC credentials, debit card details, or OTPs.
2. **Voluntary Demographics:** Citizen profile fields (income bracket, land size, student status) are voluntary and solely used for calculating scheme eligibility.
3. **No Uncorroborated Fraud Claims:** Never equate missing information with fraud. If authoritative records are absent, classify as `unable_to_verify` or `suspicious_needs_verification`.
4. **No Phantom Confirmations:** Never report an application milestone or notification delivery as successful unless explicitly confirmed.
