# Find My Yojna — UI Component Library Guide

## 1. Overview & Visual Aesthetic

The Find My Yojna UI component library provides accessible, high-performance React components tailored to the Indian citizen welfare scheme discovery experience.

### Visual Foundations (Uploaded UI Reference Board)
- **Palette:** Soft pastel lavender (`#F4F1FD`), powder blue (`#EAF2FD`), mint highlight (`#E8F8F0`), and pure white surfaces.
- **Glassmorphism:** Translucent glass cards with `backdrop-filter: blur(16px)` and delicate borders (`rgba(255, 255, 255, 0.6)`).
- **Geometry:** Gentle curvatures ranging from `12px` to `24px` radius, with pill-shaped action buttons and tags (`border-radius: 9999px`).
- **Elevation:** Soft ambient diffuse drop-shadows (`box-shadow: 0 8px 32px rgba(118, 93, 222, 0.08)`).
- **Accessibility:** Full WCAG AA color contrast, explicit ARIA attributes, semantic headings, and keyboard navigation.

---

## 2. Component Inventory by Category

### UI Primitives (`src/components/ui`)
| Component | Key Props | Description |
| :--- | :--- | :--- |
| `Button` | `variant` ('primary'\|'secondary'\|'tertiary'), `loading` | Primary CTA and action buttons |
| `IconButton` | `label` (ARIA), `children` | Rounded icon action button |
| `Card` | `children`, `className` | Base container card |
| `GlassCard` | `children`, `className` | Glassmorphic card with translucent background & blur |
| `Badge` | `tone` ('default'\|'success'\|'warning'\|'danger') | Status badge with pill radius |
| `Avatar` | `name`, `src`, `size` | User avatar with fallback initials |
| `Tooltip` | `label`, `children` | Accessible hover tooltip |
| `Modal` | `open`, `onClose`, `title`, `children` | Accessible dialog with keyboard trap & escape handler |
| `Drawer` | `open`, `onClose`, `title`, `children` | Bottom/side sliding sheet |
| `Tabs` | `items`, `value`, `onChange` | Accessible tab switcher with arrow key navigation |
| `Accordion` | `title`, `children`, `defaultOpen` | Expandable details summary |
| `Dropdown` | `label`, `options`, `onSelect` | Select dropdown menu |
| `Input` | `label`, `hint`, `error`, `id` | Form text input with floating label support |
| `Textarea` | `label`, `hint`, `error`, `id` | Multi-line text field |
| `Select` | `label`, `options`, `hint`, `error` | Form select dropdown |
| `Checkbox` | `label`, `description` | Form checkbox with label & description |
| `RadioGroup` | `name`, `label`, `value`, `options` | Form radio group selection |
| `Switch` | `label`, `checked`, `onChange` | Toggle switch |
| `ProgressBar` | `value`, `max`, `label` | Linear progress bar with percentage readout |
| `CircularProgress` | `value`, `max`, `label`, `size` | Circular ring progress (e.g. 75% match) |
| `Skeleton` | `label` | Shimmer placeholder for loading states |
| `Toast` | `title`, `message`, `tone`, `onClose` | Temporary toast notification |
| `EmptyState` | `title`, `description`, `action`, `icon` | Illustrated zero-data screen |
| `LoadingState` | `label` | Spinner loading indicator |
| `ErrorState` | `title`, `message`, `onRetry` | Error boundary presentation card |
| `FeatureHighlights`| `items` | 3-column banner (Secure, AI-Powered, Updated) |

---

### Nova AI Assistant (`src/components/assistant`)
| Component | Key Props | Description |
| :--- | :--- | :--- |
| `AIOrb` | `size`, `state`, `label`, `hasRing` | Multi-layered 3D glowing sphere with planetary celestial ring |
| `NovaAssistantCard` | `title`, `description`, `onAction` | Prominent purple banner card introducing Nova |
| `AssistantGreeting`| `userName`, `headline`, `subline` | "Hello, User! Let's find your perfect scheme" hero |
| `SuggestedPromptCard`| `prompt`, `onClick` | Clickable conversational query prompt |
| `SuggestedActions` | `actions`, `onActionSelect` | Pill action buttons below assistant replies |
| `ChatMessage` | `message`, `sender`, `timestamp` | User or Nova chat bubble with avatar |
| `ChatComposer` | `onSubmit`, `placeholder` | Prompt input field with send CTA button |
| `TypingIndicator` | `label` | 3-dot pulsating Nova thinking animation |
| `MessageFeedback` | `onHelpful`, `onUnhelpful` | Helpful feedback prompt |
| `SourceCitation` | `title`, `sourceUrl`, `verified` | Clickable verified government source link |

---

### Schemes & Eligibility (`src/components/schemes`)
| Component | Key Props | Description |
| :--- | :--- | :--- |
| `SchemeCard` | `scheme`, `onSelect`, `featuredImage` | Scheme card with thumbnail, popular tag, and action |
| `FeatureCard` | `title`, `description`, `icon`, `onClick` | Feature grid icon card (Discover, Match, TrustScan, Pulse, Vault, Signals) |
| `EligibilityHeroCard` | `onCheckEligibility` | "Check Your Eligibility" card with clipboard icon |
| `InfoCard` | `title`, `subtitle`, `icon` | "You're eligible! for this scheme" card |
| `EligibilityBadge` | `status` | Color-coded status badge for the 4 match states |
| `EligibilityBreakdown` | `result` | Detailed passing/failing criteria list |
| `EligibilityChecklist`| `items`, `onToggle` | Interactive user criteria checklist |
| `SchemeDeadlineCard` | `schemeTitle`, `deadline` | Card alerting about upcoming deadlines |
| `SchemeUpdateCard` | `schemeTitle`, `summary`, `amendedAt` | Pulse policy amendment card |

---

### TrustScan Verification (`src/components/verification`)
| Component | Key Props | Description |
| :--- | :--- | :--- |
| `VerificationInput` | `onVerify`, `loading` | Search bar for URLs, claims, or WhatsApp messages |
| `VerificationResult` | `report` | Visual card showing Verified / Fake / Warning verdict |
| `VerificationEvidenceCard` | `evidence` | Government gazette or department source evidence |
| `VerificationWarning`| `title`, `tips` | Anti-phishing security alert banner |
| `OfficialSourceCard` | `source` | Official ministry domain badge (`.gov.in`, `.nic.in`) |

---

### Vault Documents (`src/components/documents`)
| Component | Key Props | Description |
| :--- | :--- | :--- |
| `DocumentUploadZone` | `onFilesSelected`, `maxSizeMb` | Drag & drop area with cloud upload icon (PDF/JPG/PNG max 10MB) |
| `DocumentCard` | `document`, `onView`, `onDelete` | Card displaying document metadata and status |
| `DocumentStatus` | `status` | Verified / Pending / Action Required indicator |
| `ExtractedInformationReview` | `fields`, `onConfirm` | OCR verification review table |

---

### Notifications & Signals (`src/components/notifications`)
| Component | Key Props | Description |
| :--- | :--- | :--- |
| `NotificationCard` | `notification`, `onMarkRead` | Notification item with tone and action CTA |
| `AlertCard` | `type` ('warning'\|'deadline'), `title`, `description` | Notice cards matching the reference board design |

---

### Track & Applications (`src/components/applications`)
| Component | Key Props | Description |
| :--- | :--- | :--- |
| `ApplicationProgressStepper` | `currentStep`, `steps` | 5-stage application pipeline stepper |
| `ApplicationChecklist`| `items`, `onComplete` | Step-by-step submission requirements checklist |

---

### You & Profile (`src/components/profile`)
| Component | Key Props | Description |
| :--- | :--- | :--- |
| `ProfileSummaryCard` | `profile`, `onEdit` | Citizen identity overview with masked identifiers |
| `LanguageSelector` | `currentLanguage`, `onChange` | Multi-lingual dropdown (English, Hindi, Odia, etc.) |
| `ConsentNotice` | `onAccept`, `onDecline` | Citizen data protection & consent modal/banner |
| `PrivacyNotice` | `onLearnMore` | Safe storage & no-Aadhaar-leak disclaimer |
| `OfflineStatusIndicator` | `isOnline` | Live/offline connectivity indicator |
| `SyncStatusIndicator` | `status` | Sync status with local storage |

---

### Navigation (`src/components/navigation`)
| Component | Key Props | Description |
| :--- | :--- | :--- |
| `HeaderNav` | `title`, `userName`, `avatarUrl` | Top branded navigation bar |
| `FeatureNav` | `activeFeature`, `onSelect` | Floating navigation pill / bottom bar |
| `Breadcrumbs` | `items` | Hierarchical navigation trail |
| `FooterNav` | `links`, `copyright` | Footer with legal and official links |

---

## 3. Usage Example: Building a Screen

```tsx
import React, { useState } from 'react';
import {
  AIOrb,
  AssistantGreeting,
  NovaAssistantCard,
  FeatureCard,
  SchemeCard,
  AlertCard,
  DocumentUploadZone,
  useOnlineStatus,
} from 'find-my-yojna';

export function DashboardExample() {
  const isOnline = useOnlineStatus();
  const [orbState, setOrbState] = useState<'idle' | 'listening' | 'speaking'>('idle');

  return (
    <div className="hs-screen">
      {/* Nova AI Orb with Celestial Planetary Ring */}
      <div style={{ display: 'flex', justifyContent: 'center', margin: '2rem 0' }}>
        <AIOrb size={120} state={orbState} hasRing={true} label="Nova Assistant" />
      </div>

      <AssistantGreeting
        userName="Citizen"
        headline="Let's find your perfect scheme ✨"
      />

      <NovaAssistantCard
        title="Nova"
        description="Ask anything about government schemes..."
        onAction={() => setOrbState('listening')}
      />

      {/* Feature Grid */}
      <div className="hs-grid hs-grid--3">
        <FeatureCard title="Discover Schemes" icon="🧭" />
        <FeatureCard title="Match Eligibility" icon="🛡️" />
        <FeatureCard title="TrustScan Verify" icon="✅" />
        <FeatureCard title="Pulse Updates" icon="📈" />
        <FeatureCard title="Vault Documents" icon="📁" />
        <FeatureCard title="Signals Alerts" icon="🔔" />
      </div>

      {/* Alerts */}
      <AlertCard
        type="warning"
        title="Important Update"
        description="Check new guidelines for Ayushman Bharat"
      />
      <AlertCard
        type="deadline"
        title="Deadline Approaching"
        description="Apply before 31 Dec for PM Awas Yojna"
      />

      {/* Upload Zone */}
      <DocumentUploadZone
        onFilesSelected={(files) => console.log('Uploaded:', files)}
        maxSizeMb={10}
      />
    </div>
  );
}
```
