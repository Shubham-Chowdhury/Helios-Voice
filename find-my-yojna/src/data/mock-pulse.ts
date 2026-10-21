/**
 * Find My Yojna — Synthetic Demonstration Pulse Updates (mock-pulse.ts)
 * Live monitoring updates on scheme criteria, deadline changes, and portal revisions.
 */

import type { PulseSchemeUpdate } from '../types/scheme-notification';

export const MOCK_PULSE_UPDATES: PulseSchemeUpdate[] = [
  {
    id: 'pulse-001',
    schemeId: 'scheme-pm-kisan-001',
    schemeTitle: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    changeType: 'deadline_extension',
    headline: 'Mandatory e-KYC Verification Deadline Extended',
    changeSummary:
      'The Department of Agriculture has extended the deadline for Aadhaar OTP-based and biometric e-KYC for PM-KISAN beneficiaries to ensure zero disruption in the upcoming 18th installment release.',
    detailedDiff: [
      {
        fieldChanged: 'eKYC Compliance Deadline',
        previousValue: 'January 31, 2026',
        newValue: 'March 31, 2026',
      },
    ],
    impactLevel: 'high',
    sourceTimestamp: '2026-02-14T06:30:00Z',
    officialGazetteRef: 'Press Information Bureau (PIB) Release ID: 2011984',
    officialSourceUrl: 'https://pmkisan.gov.in',
    effectiveDate: '2026-02-01T00:00:00Z',
    isSyntheticUpdate: true,
  },
  {
    id: 'pulse-002',
    schemeId: 'scheme-surya-ghar-003',
    schemeTitle: 'PM Surya Ghar: Muft Bijli Yojana',
    changeType: 'benefit_revision',
    headline: 'DISCOM Net-Metering SLA Reduced to 15 Days',
    changeSummary:
      'State electricity regulatory commissions have revised net-meter installation guidelines. Distribution companies (DISCOMs) must now complete technical feasibility and meter installation within 15 calendar days of application.',
    detailedDiff: [
      {
        fieldChanged: 'Net-Meter Installation SLA',
        previousValue: '30 Business Days',
        newValue: '15 Calendar Days',
      },
    ],
    impactLevel: 'medium',
    sourceTimestamp: '2026-02-16T11:00:00Z',
    officialSourceUrl: 'https://pmsuryaghar.gov.in',
    effectiveDate: '2026-03-01T00:00:00Z',
    isSyntheticUpdate: true,
  },
  {
    id: 'pulse-003',
    schemeId: 'scheme-post-matric-004',
    schemeTitle: 'Post-Matric Scholarship for Scheduled Castes & Minorities',
    changeType: 'portal_migration',
    headline: 'State Single Sign-On (SSO) Portal Integration Complete',
    changeSummary:
      'Scholarship verification has transitioned to unified DigiLocker credential fetching. Students can now attach marksheets and caste certificates directly without uploading physical scanned copies.',
    impactLevel: 'medium',
    sourceTimestamp: '2026-02-10T09:00:00Z',
    officialSourceUrl: 'https://scholarships.gov.in',
    effectiveDate: '2026-02-10T00:00:00Z',
    isSyntheticUpdate: true,
  },
];
