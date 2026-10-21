/**
 * Find My Yojna — TrustScan Domain Types (scheme-verification-report.ts)
 * Feature: "TrustScan" (Scheme and link verification)
 *
 * CRITICAL SAFETY PRINCIPLE:
 * Never equate missing information with fraud. If a scheme or link cannot be corroborated,
 * it must be reported as 'unable_to_verify' or 'suspicious_needs_verification', NOT 'confirmed_fraudulent'
 * unless definitive impersonation or malicious indicators are proved.
 */

import type { ISODateString, ReportId, SchemeId } from './common';

export type VerificationState =
  | 'officially_confirmed'              // Verified against official .gov.in registry / gazette
  | 'suspicious_needs_verification'     // Inconsistencies detected (e.g. fees asked for free scheme)
  | 'unable_to_verify'                  // Insufficient official records or novel state circular
  | 'confirmed_fraudulent';             // Active malicious intent, credential phishing, spoofing

export type EvidenceCategory =
  | 'domain_verification'
  | 'registry_cross_check'
  | 'fee_solicitation_check'
  | 'whatsapp_viral_pattern'
  | 'ssl_certificate_validity'
  | 'government_portal_impersonation'
  | 'official_gazette_record';

export interface TrustEvidenceItem {
  id: string;
  category: EvidenceCategory;
  findingTitle: string;
  detail: string;
  isPositive: boolean; // true = corroborating authenticity, false = risk indicator
  riskLevel: 'none' | 'low' | 'medium' | 'high' | 'critical';
  sourceUrl?: string;
}

export interface ConfirmedClaimItem {
  claim: string;
  officialFact: string;
  isAccurate: boolean;
  citation?: string;
}

export interface VerificationConflict {
  item: string;
  submittedClaim: string;
  officialGazetteFact: string;
  severity: 'moderate' | 'severe';
  explanation: string;
}

export interface SafeNextStep {
  stepNumber: number;
  guidanceText: string;
  isCriticalWarning?: boolean;
  officialDestinationUrl?: string;
}

export interface SchemeVerificationReport {
  id: ReportId;
  targetQueryOrUrl: string;
  associatedSchemeId?: SchemeId;
  overallState: VerificationState;
  
  /**
   * Numeric integrity confidence score (0 to 100)
   */
  safetyScore: number;
  
  executiveSummary: string;
  
  /**
   * List of granular forensic findings
   */
  evidence: TrustEvidenceItem[];

  /**
   * Confirmed true claims made in the inspected material
   */
  confirmedClaims: ConfirmedClaimItem[];

  /**
   * Direct conflicts between submitted claim and official government policy
   */
  conflicts: VerificationConflict[];

  /**
   * Unverifiable aspects where authoritative records are absent (NOT treated as fraud)
   */
  unknowns: string[];

  /**
   * Legitimate counterpart government sources
   */
  officialSources: string[];

  /**
   * Actionable precautions and verified application routes for the citizen
   */
  safeNextSteps: SafeNextStep[];

  verifiedAt: ISODateString;
  analyzerVersion: string;
  isSyntheticReport?: boolean;
}
