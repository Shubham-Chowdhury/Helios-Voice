/**
 * Find My Yojna — Eligibility Matching Domain Types (eligibility-result.ts)
 * Feature: "Match" (Eligibility matching)
 */

import type { ISODateString, SchemeId, UserId } from './common';

export type EligibilityState =
  | 'eligible'                 // All criteria verified satisfied
  | 'potentially_eligible'     // Key criteria match, non-blocking conditions pending
  | 'ineligible'               // One or more hard criteria definitely failed
  | 'insufficient_information'; // Critical attributes missing from user profile

export interface CriteriaEvaluationItem {
  criterionId: string;
  criterionLabel: string;
  expectedCondition: string;
  userProvidedValue: unknown;
  status: 'passed' | 'failed' | 'unknown' | 'waived';
  explanation: string;
  sourceReferenceNotice?: string;
  isMandatory: boolean;
}

export interface MissingInformationItem {
  fieldKey: string;
  fieldLabel: string;
  promptQuestion: string;
  whyNeeded: string;
  suggestedInputType: 'select' | 'number' | 'boolean' | 'text' | 'document_upload';
  impactOnMatch: 'high' | 'medium' | 'low';
}

export interface SchemeEligibilityMatch {
  schemeId: SchemeId;
  schemeTitle: string;
  userId?: UserId;
  state: EligibilityState;
  
  /**
   * Confidence level from 0 to 100 representing certainty of determination
   */
  confidenceScore: number;
  
  /**
   * Plain-language reasons explaining the determination
   */
  summaryReasons: string[];

  /**
   * Item-by-item breakdown of individual criteria checks
   */
  evaluatedCriteria: CriteriaEvaluationItem[];

  /**
   * Fields that the user can provide to turn 'insufficient_information' or 'potentially_eligible'
   * into a definitive evaluation.
   */
  missingInformation: MissingInformationItem[];

  /**
   * Estimated value of benefits if eligible
   */
  estimatedBenefitSummary?: string;

  /**
   * Citation to official rules or guidelines
   */
  officialRuleReference?: string;

  /**
   * Recommended safe next action for citizen
   */
  recommendedAction: string;

  evaluatedAt: ISODateString;
  engineVersion: string;
  isSyntheticEvaluation?: boolean;
}
