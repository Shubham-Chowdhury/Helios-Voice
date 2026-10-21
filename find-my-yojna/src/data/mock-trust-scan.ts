/**
 * Find My Yojna — Synthetic Demonstration TrustScan Reports (mock-trust-scan.ts)
 * Covers all four verification states:
 * 1. officially_confirmed
 * 2. suspicious_needs_verification
 * 3. unable_to_verify
 * 4. confirmed_fraudulent
 *
 * CRITICAL SAFETY NOTE:
 * 'unable_to_verify' is strictly distinguished from 'confirmed_fraudulent'.
 * Missing information is never equated with malice or fraud.
 */

import type { SchemeVerificationReport } from '../types/scheme-verification-report';

export const MOCK_TRUST_SCAN_REPORTS: SchemeVerificationReport[] = [
  // 1. Officially Confirmed
  {
    id: 'report-ts-001',
    targetQueryOrUrl: 'https://pmkisan.gov.in',
    associatedSchemeId: 'scheme-pm-kisan-001',
    overallState: 'officially_confirmed',
    safetyScore: 99,
    executiveSummary:
      'The inspected destination is the authentic, official Central Government portal hosted on the National Informatics Centre (NIC) .gov.in domain infrastructure with valid SSL certification.',
    evidence: [
      {
        id: 'ev-01',
        category: 'domain_verification',
        findingTitle: 'Legitimate Government TLD Verified',
        detail: 'Hostname terminates in .gov.in, managed exclusively by National Informatics Centre (NIC), Government of India.',
        isPositive: true,
        riskLevel: 'none',
        sourceUrl: 'https://pmkisan.gov.in',
      },
      {
        id: 'ev-02',
        category: 'registry_cross_check',
        findingTitle: 'Official Ministry Listing',
        detail: 'Cataloged in India.gov.in National Portal Directory under Ministry of Agriculture & Farmers Welfare.',
        isPositive: true,
        riskLevel: 'none',
      },
    ],
    confirmedClaims: [
      {
        claim: 'Provides Rs. 6,000 annual DBT in 3 installments',
        officialFact: 'Confirmed by Gazette Notification No. 12-2/2019-Credit-I',
        isAccurate: true,
        citation: 'Ministry of Agriculture Gazette',
      },
    ],
    conflicts: [],
    unknowns: [],
    officialSources: ['https://pmkisan.gov.in', 'https://india.gov.in'],
    safeNextSteps: [
      {
        stepNumber: 1,
        guidanceText: 'You may safely proceed to register or check your beneficiary status on pmkisan.gov.in.',
        officialDestinationUrl: 'https://pmkisan.gov.in',
      },
    ],
    verifiedAt: '2026-02-18T08:00:00Z',
    analyzerVersion: '1.9.4-trustscan',
    isSyntheticReport: true,
  },

  // 2. Suspicious Needs Verification
  {
    id: 'report-ts-002',
    targetQueryOrUrl: 'https://kisan-relief-bonus-online.org/apply',
    associatedSchemeId: 'scheme-pm-kisan-001',
    overallState: 'suspicious_needs_verification',
    safetyScore: 42,
    executiveSummary:
      'The submitted link claims to offer a special "Kisan Relief Bonus of Rs. 15,000", but routes to a non-government (.org) host that demands a Rs. 250 processing fee. No official gazette or ministry release corroborates this bonus.',
    evidence: [
      {
        id: 'ev-03',
        category: 'domain_verification',
        findingTitle: 'Non-Government Domain TLD',
        detail: 'Operates on .org rather than official .gov.in or .nic.in namespace.',
        isPositive: false,
        riskLevel: 'high',
      },
      {
        id: 'ev-04',
        category: 'fee_solicitation_check',
        findingTitle: 'Application Fee Demanded',
        detail: 'Portal requests Rs. 250 registration fee. Authentic central government farmer schemes do not charge application processing fees.',
        isPositive: false,
        riskLevel: 'high',
      },
    ],
    confirmedClaims: [],
    conflicts: [
      {
        item: 'Registration Fee',
        submittedClaim: 'Rs. 250 compulsory processing charge',
        officialGazetteFact: 'PM-KISAN and associated farmer portals are 100% free of charge',
        severity: 'severe',
        explanation: 'Genuine welfare schemes do not demand upfront fees from beneficiaries.',
      },
    ],
    unknowns: ['Registrant entity details are privacy-masked on domain registry.'],
    officialSources: ['https://pmkisan.gov.in'],
    safeNextSteps: [
      {
        stepNumber: 1,
        guidanceText: 'Do NOT pay any registration or processing fees on this portal.',
        isCriticalWarning: true,
      },
      {
        stepNumber: 2,
        guidanceText: 'Visit the official PM-KISAN portal directly at https://pmkisan.gov.in.',
        officialDestinationUrl: 'https://pmkisan.gov.in',
      },
    ],
    verifiedAt: '2026-02-18T09:15:00Z',
    analyzerVersion: '1.9.4-trustscan',
    isSyntheticReport: true,
  },

  // 3. Unable to Verify (Distinguished from fraud!)
  {
    id: 'report-ts-003',
    targetQueryOrUrl: 'Circular #PRD/2026/89: Gram Panchayat Borewell Subsidy Scheme',
    overallState: 'unable_to_verify',
    safetyScore: 60,
    executiveSummary:
      'We cannot find an online digitized gazette entry or official state department notification for this circular number. This may be a newly drafted local panchayat initiative or offline circular that has not yet synced to state digital archives.',
    evidence: [
      {
        id: 'ev-05',
        category: 'registry_cross_check',
        findingTitle: 'No Digital Gazette Record Found',
        detail: 'Circular number PRD/2026/89 is not currently indexed in the State e-Gazette repository.',
        isPositive: false,
        riskLevel: 'low',
      },
    ],
    confirmedClaims: [],
    conflicts: [],
    unknowns: [
      'Authenticity of the local Gram Panchayat letterhead seal cannot be confirmed digitally without physically contacting the Block Development Office (BDO).',
      'The scheme may be a newly announced district-level panchayat project.',
    ],
    officialSources: ['https://panchayat.gov.in'],
    safeNextSteps: [
      {
        stepNumber: 1,
        guidanceText: 'Do not submit sensitive financial documents until verified.',
      },
      {
        stepNumber: 2,
        guidanceText: 'Verify the physical circular with your local Panchayat Secretary or Block Development Officer (BDO).',
      },
    ],
    verifiedAt: '2026-02-18T10:30:00Z',
    analyzerVersion: '1.9.4-trustscan',
    isSyntheticReport: true,
  },

  // 4. Confirmed Fraudulent
  {
    id: 'report-ts-004',
    targetQueryOrUrl: 'http://pm-kisan-yojana-dbt-kyc.xyz/login.html',
    associatedSchemeId: 'scheme-pm-kisan-001',
    overallState: 'confirmed_fraudulent',
    safetyScore: 5,
    executiveSummary:
      'CRITICAL SECURITY ALERT: This is a verified malicious phishing page actively masquerading as the PM-KISAN portal. It attempts to steal citizen banking credentials, ATM PINs, and mobile OTPs under the pretext of mandatory e-KYC.',
    evidence: [
      {
        id: 'ev-06',
        category: 'government_portal_impersonation',
        findingTitle: 'Direct Visual Impersonation & Cloned Assets',
        detail: 'Cloned National Portal CSS and unauthorized government emblems deployed to deceive users.',
        isPositive: false,
        riskLevel: 'critical',
      },
      {
        id: 'ev-07',
        category: 'fee_solicitation_check',
        findingTitle: 'Bank PIN & OTP Harvesting Detected',
        detail: 'Forms on this page explicitly harvest ATM PINs and OTPs, violating Indian Cybercrime prevention standards.',
        isPositive: false,
        riskLevel: 'critical',
      },
    ],
    confirmedClaims: [],
    conflicts: [
      {
        item: 'Security Credentials',
        submittedClaim: 'Demands 4-digit ATM PIN to release pending DBT installment',
        officialGazetteFact: 'Government portals NEVER ask for ATM PINs, internet banking passwords, or OTPs',
        severity: 'severe',
        explanation: 'Active credential theft detected.',
      },
    ],
    unknowns: [],
    officialSources: ['https://pmkisan.gov.in', 'https://cybercrime.gov.in'],
    safeNextSteps: [
      {
        stepNumber: 1,
        guidanceText: 'DO NOT enter your mobile number, bank account, ATM PIN, or OTP on this site.',
        isCriticalWarning: true,
      },
      {
        stepNumber: 2,
        guidanceText: 'If you have entered credentials, immediately block your debit card with your bank helpline.',
        isCriticalWarning: true,
      },
      {
        stepNumber: 3,
        guidanceText: 'Report this phishing link to the National Cyber Crime Reporting Portal at cybercrime.gov.in or helpline 1930.',
        officialDestinationUrl: 'https://cybercrime.gov.in',
      },
    ],
    verifiedAt: '2026-02-18T11:00:00Z',
    analyzerVersion: '1.9.4-trustscan',
    isSyntheticReport: true,
  },
];
