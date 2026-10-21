/**
 * Find My Yojna — Brand & Feature Names (brand.ts)
 * Central canonical references for product branding, feature naming, and assistant identity.
 */

export const BRAND_NAME = 'Find My Yojna' as const;
export const BRAND_SHORT_NAME = 'FMY' as const;
export const BRAND_TAGLINE = 'Government benefits, made easier.' as const;
export const BRAND_PREFIX = 'fmy' as const;

export const AI_ASSISTANT_NAME = 'Nova' as const;
export const AI_ASSISTANT_ROLE = 'Autonomous Welfare Guide & Scheme Navigator' as const;

/**
 * Feature Names System
 */
export const FEATURES = {
  DISCOVER: {
    name: 'Discover',
    tagline: 'Government scheme discovery',
    description: 'Explore verified Central and State welfare initiatives tailored to citizens.',
  },
  MATCH: {
    name: 'Match',
    tagline: 'Eligibility matching',
    description: 'Multi-criteria dynamic eligibility scoring with transparent criteria reasons.',
  },
  TRUST_SCAN: {
    name: 'TrustScan',
    tagline: 'Scheme and link verification',
    description: 'Independent verification engine protecting citizens against impersonation and phishing.',
  },
  PULSE: {
    name: 'Pulse',
    tagline: 'Supported scheme monitoring and updates',
    description: 'Live alerts on scheme criteria updates, deadline extensions, and portal revisions.',
  },
  VAULT: {
    name: 'Vault',
    tagline: 'Document organization',
    description: 'Encrypted citizen document manager with extraction, confirmation, and readiness tracking.',
  },
  SIGNALS: {
    name: 'Signals',
    tagline: 'Notifications and important alerts',
    description: 'Timely reminders for application deadlines, status milestones, and scheme alerts.',
  },
  TRACK: {
    name: 'Track',
    tagline: 'Application guidance and progress',
    description: 'Step-by-step guidance through submission checkpoints and disbursement milestones.',
  },
  YOU: {
    name: 'You',
    tagline: 'Personal profile and preferences',
    description: 'Citizen demographic context, language options, and privacy consents.',
  },
} as const;

export type FeatureKey = keyof typeof FEATURES;
