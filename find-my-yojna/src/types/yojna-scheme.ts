/**
 * Find My Yojna — Government Scheme Domain Types (yojna-scheme.ts)
 * Feature: "Discover" (Government scheme discovery)
 */

import type {
  ISODateString,
  IndianStateOrUT,
  SchemeCategory,
  SchemeId,
} from './common';

export type SchemeJurisdiction = 'central' | 'state' | 'joint';

export type BenefitType =
  | 'direct_benefit_transfer' // DBT cash transfers
  | 'interest_subsidy'        // Loan interest subvention
  | 'capital_subsidy'         // Asset acquisition support
  | 'insurance_coverage'      // Health or crop coverage
  | 'scholarship_stipend'     // Educational funds
  | 'in_kind_goods'           // Seeds, equipment, rations
  | 'free_service'            // Diagnostics, training
  | 'guaranteed_credit';      // Collateral-free credit

export interface SchemeBenefit {
  type: BenefitType;
  title: string;
  summary: string;
  amountInInr?: number;
  maxAmountInInr?: number;
  disbursementFrequency?: 'one_time' | 'monthly' | 'quarterly' | 'annual' | 'milestone_based';
  nonMonetaryPerks?: string[];
}

export type CriterionOperator =
  | 'equals'
  | 'in'
  | 'less_than'
  | 'less_than_or_equal'
  | 'greater_than'
  | 'greater_than_or_equal'
  | 'between'
  | 'contains';

export interface EligibilityCriterionRule {
  criterionId: string;
  field: string;
  label: string;
  description: string;
  operator: CriterionOperator;
  expectedValue: unknown;
  isMandatory: boolean;
  citationNotice?: string;
}

export interface RequiredDocumentSpec {
  documentType: string;
  label: string;
  description: string;
  isMandatory: boolean;
  acceptableFormats?: string[];
  alternativeAllowed?: boolean;
  alternativeOptions?: string[];
}

export interface SchemeDeadlineInfo {
  hasDeadline: boolean;
  applicationDeadline: ISODateString | null;
  isOngoing: boolean;
  fiscalYear?: string;
  nextBatchDate?: ISODateString | null;
  deadlineNotice?: string;
}

export interface OfficialSourceMetadata {
  departmentAuthority: string;
  ministryName: string;
  officialPortalUrl: string;
  applicationUrl?: string;
  guidelinesPdfUrl?: string;
  lastVerifiedDate: ISODateString;
  gazetteCitation?: string;
  nodalContactNumber?: string;
  nodalEmail?: string;
}

export interface YojnaScheme {
  id: SchemeId;
  slug: string;
  title: string;
  shortCode?: string;
  tagline: string;
  summary: string;
  detailedDescription: string;
  category: SchemeCategory;
  jurisdiction: SchemeJurisdiction;
  state?: IndianStateOrUT; // Present when jurisdiction is 'state' or 'joint'
  targetAudience: string[];
  benefits: SchemeBenefit[];
  eligibilityRules: EligibilityCriterionRule[];
  requiredDocuments: RequiredDocumentSpec[];
  deadlineInfo: SchemeDeadlineInfo;
  officialSource: OfficialSourceMetadata;
  tags: string[];
  isFeatured?: boolean;
  popularityScore?: number;
  publishedAt: ISODateString;
  updatedAt: ISODateString;

  /**
   * Clearly flags mock/synthetic demonstration records.
   */
  isSyntheticRecord?: boolean;
}
