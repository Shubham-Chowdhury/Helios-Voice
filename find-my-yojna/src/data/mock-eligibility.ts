/**
 * Find My Yojna — Synthetic Demonstration Eligibility Results (mock-eligibility.ts)
 * Covers all four eligibility states:
 * 1. eligible
 * 2. potentially_eligible
 * 3. ineligible
 * 4. insufficient_information
 */

import type { SchemeEligibilityMatch } from '../types/eligibility-result';

export const MOCK_ELIGIBILITY_RESULTS: SchemeEligibilityMatch[] = [
  // 1. Eligible State: Rajesh Kumar on PM-KISAN
  {
    schemeId: 'scheme-pm-kisan-001',
    schemeTitle: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    userId: 'user-synth-001',
    state: 'eligible',
    confidenceScore: 96,
    summaryReasons: [
      'You are registered as a smallholder farmer with marginal cultivable landholding (1.2 hectares).',
      'Your family annual income bracket (< 1 Lakh) satisfies national guidelines.',
      'All compulsory primary criteria are fulfilled based on your profile.',
    ],
    evaluatedCriteria: [
      {
        criterionId: 'crit-pmk-01',
        criterionLabel: 'Farmer Occupation',
        expectedCondition: 'Occupation is smallholder farmer or agricultural laborer',
        userProvidedValue: 'smallholder_farmer',
        status: 'passed',
        explanation: 'Matches farmer occupational classification',
        isMandatory: true,
      },
      {
        criterionId: 'crit-pmk-02',
        criterionLabel: 'Cultivable Land Ownership',
        expectedCondition: 'Marginal or small cultivable landholding',
        userProvidedValue: 'marginal',
        status: 'passed',
        explanation: 'Land records corroborate marginal holding',
        isMandatory: true,
      },
    ],
    missingInformation: [],
    estimatedBenefitSummary: 'Rs. 6,000 / year via direct bank transfer in 3 tranches of Rs. 2,000',
    officialRuleReference: 'PM-KISAN Operational Guidelines 2024, Section 3.1',
    recommendedAction: 'Proceed to Track to review required documents and begin application on pmkisan.gov.in',
    evaluatedAt: '2026-02-18T10:00:00Z',
    engineVersion: '2.4.0-nova',
    isSyntheticEvaluation: true,
  },

  // 2. Potentially Eligible State: Sunita Bai on PM SVANidhi
  {
    schemeId: 'scheme-pm-svanidhi-002',
    schemeTitle: 'PM Street Vendor\'s AtmaNirbhar Nidhi (PM SVANidhi)',
    userId: 'user-synth-003',
    state: 'potentially_eligible',
    confidenceScore: 78,
    summaryReasons: [
      'Your occupation matches the target category (Street Vendor / Micro Entrepreneur).',
      'Urban residency requirement is met.',
      'A Town Vending Committee (TVC) Certificate or ULB recommendation letter is needed to confirm loan sanction eligibility.',
    ],
    evaluatedCriteria: [
      {
        criterionId: 'crit-pms-01',
        criterionLabel: 'Vending Activity',
        expectedCondition: 'Street vendor or micro-hawker in urban jurisdiction',
        userProvidedValue: 'street_vendor_micro_entrepreneur',
        status: 'passed',
        explanation: 'Occupation criterion satisfied',
        isMandatory: true,
      },
      {
        criterionId: 'crit-pms-02',
        criterionLabel: 'Town Vending Certificate',
        expectedCondition: 'ULB issued vending ID card or TVC letter of recommendation',
        userProvidedValue: null,
        status: 'unknown',
        explanation: 'Vending certificate not yet linked in your Vault',
        isMandatory: true,
      },
    ],
    missingInformation: [
      {
        fieldKey: 'vending_certificate_status',
        fieldLabel: 'ULB Vending Certificate / ID Card',
        promptQuestion: 'Do you possess a vending card issued by your Municipal Corporation?',
        whyNeeded: 'Lending institutions require municipal registration to disburse the collateral-free working capital loan.',
        suggestedInputType: 'document_upload',
        impactOnMatch: 'high',
      },
    ],
    estimatedBenefitSummary: 'Up to Rs. 10,000 working capital loan with 7% interest subvention',
    officialRuleReference: 'MoHUA SVANidhi Scheme Manual, Clause 4.2',
    recommendedAction: 'Upload your Vending ID in Vault or request a municipal Letter of Recommendation (LoR).',
    evaluatedAt: '2026-02-18T10:05:00Z',
    engineVersion: '2.4.0-nova',
    isSyntheticEvaluation: true,
  },

  // 3. Ineligible State: Priya Sharma on PM-KISAN
  {
    schemeId: 'scheme-pm-kisan-001',
    schemeTitle: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    userId: 'user-synth-002',
    state: 'ineligible',
    confidenceScore: 99,
    summaryReasons: [
      'PM-KISAN is exclusively designated for landholding agricultural families.',
      'Your profile indicates non-agricultural student status with no cultivable land ownership.',
    ],
    evaluatedCriteria: [
      {
        criterionId: 'crit-pmk-01',
        criterionLabel: 'Farmer Occupation',
        expectedCondition: 'Smallholder or agricultural cultivator',
        userProvidedValue: 'student',
        status: 'failed',
        explanation: 'Applicant is registered as a full-time student, not an agriculturalist',
        isMandatory: true,
      },
      {
        criterionId: 'crit-pmk-02',
        criterionLabel: 'Cultivable Land Ownership',
        expectedCondition: 'Registered agricultural land title in revenue records',
        userProvidedValue: 'landless',
        status: 'failed',
        explanation: 'No cultivable land ownership recorded',
        isMandatory: true,
      },
    ],
    missingInformation: [],
    officialRuleReference: 'PM-KISAN Exclusion Criteria, Category II',
    recommendedAction: 'Explore Education and Skill Development schemes in Discover tailored for students.',
    evaluatedAt: '2026-02-18T10:10:00Z',
    engineVersion: '2.4.0-nova',
    isSyntheticEvaluation: true,
  },

  // 4. Insufficient Information State: Priya Sharma on PM Surya Ghar
  {
    schemeId: 'scheme-surya-ghar-003',
    schemeTitle: 'PM Surya Ghar: Muft Bijli Yojana',
    userId: 'user-synth-002',
    state: 'insufficient_information',
    confidenceScore: 40,
    summaryReasons: [
      'Your state and urban classification align with scheme availability.',
      'We cannot evaluate rooftop solar subsidy without residential roof suitability and consumer electricity connection details.',
    ],
    evaluatedCriteria: [
      {
        criterionId: 'crit-sgy-01',
        criterionLabel: 'Residential Connection',
        expectedCondition: 'Domestic DISCOM electricity consumer connection',
        userProvidedValue: null,
        status: 'unknown',
        explanation: 'Electricity DISCOM consumer number not provided',
        isMandatory: true,
      },
    ],
    missingInformation: [
      {
        fieldKey: 'residential_electricity_consumer_number',
        fieldLabel: 'Electricity Consumer Number',
        promptQuestion: 'Do you reside in an independent house or apartment with a separate electricity meter?',
        whyNeeded: 'Discom verification ensures your connection is classified as domestic tariff eligible for central subsidy.',
        suggestedInputType: 'text',
        impactOnMatch: 'high',
      },
      {
        fieldKey: 'roof_shadow_free_area',
        fieldLabel: 'Available Roof Area (sq. ft.)',
        promptQuestion: 'Approximately how much shadow-free rooftop space is available?',
        whyNeeded: 'Determines whether a 1 kW, 2 kW, or 3 kW solar array can be mounted.',
        suggestedInputType: 'number',
        impactOnMatch: 'medium',
      },
    ],
    estimatedBenefitSummary: 'Direct subsidy between Rs. 30,000 and Rs. 78,000 plus solar electricity savings',
    officialRuleReference: 'MNRE Rooftop Solar Scheme Guidelines 2024',
    recommendedAction: 'Provide your electricity bill details in You profile to calculate exact subsidy.',
    evaluatedAt: '2026-02-18T10:15:00Z',
    engineVersion: '2.4.0-nova',
    isSyntheticEvaluation: true,
  },
];
