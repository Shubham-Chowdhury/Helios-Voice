/**
 * Find My Yojna — Synthetic Demonstration Schemes (mock-schemes.ts)
 * Diverse central and state welfare initiatives for UI exploration.
 *
 * DISCLAIMER:
 * These records represent demonstration datasets prepared for UI prototyping.
 * For official application rules and deadlines, consult authoritative .gov.in portals.
 */

import type { YojnaScheme } from '../types/yojna-scheme';

export const MOCK_SCHEMES: YojnaScheme[] = [
  {
    id: 'scheme-pm-kisan-001',
    slug: 'pm-kisan-samman-nidhi',
    title: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    shortCode: 'PM-KISAN',
    tagline: 'Income support of Rs. 6,000 per year for all landholding farmer families',
    summary:
      'A Central Sector scheme to provide income support to all landholding farmers families in the country to supplement their financial needs for procuring various inputs related to agriculture.',
    detailedDescription:
      'Under the PM-KISAN scheme, an income support of Rs. 6,000 per year is provided to all eligible landholder farmer families across the country in three equal installments of Rs. 2,000 each every four months. The fund is transferred directly to the bank accounts of the beneficiaries.',
    category: 'agriculture',
    jurisdiction: 'central',
    state: 'All India',
    targetAudience: ['Smallholder Farmers', 'Marginal Farmers', 'Rural Landholders'],
    benefits: [
      {
        type: 'direct_benefit_transfer',
        title: 'Direct Income Support',
        summary: 'Direct transfer of Rs. 6,000 per annum paid in three installments of Rs. 2,000',
        amountInInr: 6000,
        disbursementFrequency: 'quarterly',
      },
    ],
    eligibilityRules: [
      {
        criterionId: 'crit-pmk-01',
        field: 'occupation',
        label: 'Farmer Occupation',
        description: 'Beneficiary must be an active landholding farmer',
        operator: 'in',
        expectedValue: ['smallholder_farmer', 'agricultural_laborer'],
        isMandatory: true,
      },
      {
        criterionId: 'crit-pmk-02',
        field: 'landHolding',
        label: 'Cultivable Land Ownership',
        description: 'Must own cultivable agricultural land in revenue records',
        operator: 'in',
        expectedValue: ['marginal', 'small', 'medium', 'large'],
        isMandatory: true,
      },
    ],
    requiredDocuments: [
      {
        documentType: 'land_record',
        label: 'Record of Rights (RoR / Khasra-Khatoni)',
        description: 'Authoritative land revenue record verifying cultivable land parcel ownership',
        isMandatory: true,
      },
      {
        documentType: 'bank_passbook_copy',
        label: 'Aadhaar-Linked Bank Account Passbook',
        description: 'First page of bank passbook indicating account number for DBT routing',
        isMandatory: true,
      },
      {
        documentType: 'identity_proof',
        label: 'Citizen Identity Proof',
        description: 'Valid national identity credential with matching demographic name',
        isMandatory: true,
      },
    ],
    deadlineInfo: {
      hasDeadline: false,
      applicationDeadline: null,
      isOngoing: true,
      fiscalYear: '2026-2027',
      deadlineNotice: 'Applications accepted year-round via State Nodal Agencies and online portal.',
    },
    officialSource: {
      departmentAuthority: 'Department of Agriculture & Farmers Welfare',
      ministryName: 'Ministry of Agriculture and Farmers Welfare',
      officialPortalUrl: 'https://pmkisan.gov.in',
      applicationUrl: 'https://pmkisan.gov.in/RegistrationFormNew.aspx',
      lastVerifiedDate: '2026-02-15T00:00:00Z',
      gazetteCitation: 'Gazette of India, Extraordinary Part II, Sec 3(i)',
      nodalContactNumber: '155261 / 011-24300606',
    },
    tags: ['agriculture', 'farmers', 'dbt', 'central', 'income-support'],
    isFeatured: true,
    popularityScore: 98,
    publishedAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-02-15T00:00:00Z',
    isSyntheticRecord: true,
  },
  {
    id: 'scheme-pm-svanidhi-002',
    slug: 'pm-svanidhi-street-vendors',
    title: 'PM Street Vendor\'s AtmaNirbhar Nidhi (PM SVANidhi)',
    shortCode: 'PM SVANidhi',
    tagline: 'Affordable working capital loans up to Rs. 50,000 for urban street vendors',
    summary:
      'A special micro-credit facility for urban and peri-urban street vendors to restart livelihoods with subsidized interest and cash-back incentives on digital transactions.',
    detailedDescription:
      'PM SVANidhi is a central sector scheme facilitating collateral-free working capital loans of Rs. 10,000, Rs. 20,000, and Rs. 50,000 on prompt repayment. It offers an interest subsidy of 7% per annum and cash-back rewards up to Rs. 1,200 per year for conducting digital transactions.',
    category: 'finance_business',
    jurisdiction: 'central',
    state: 'All India',
    targetAudience: ['Urban Street Vendors', 'Hawkers', 'Thelawalas', 'Micro Entrepreneurs'],
    benefits: [
      {
        type: 'guaranteed_credit',
        title: 'Working Capital Loan Tranche 1',
        summary: 'Collateral-free working capital loan of up to Rs. 10,000 with 1-year tenure',
        amountInInr: 10000,
        maxAmountInInr: 50000,
        disbursementFrequency: 'milestone_based',
      },
      {
        type: 'interest_subsidy',
        title: '7% Interest Subvention',
        summary: '7% annual interest subsidy credited directly to borrower account quarterly',
      },
    ],
    eligibilityRules: [
      {
        criterionId: 'crit-pms-01',
        field: 'occupation',
        label: 'Vending Activity',
        description: 'Engaged in street vending in urban/semi-urban areas',
        operator: 'equals',
        expectedValue: 'street_vendor_micro_entrepreneur',
        isMandatory: true,
      },
    ],
    requiredDocuments: [
      {
        documentType: 'occupation_proof',
        label: 'Certificate of Vending / Vending ID Card',
        description: 'Issued by Urban Local Body (ULB) / Town Vending Committee (TVC)',
        isMandatory: true,
      },
      {
        documentType: 'identity_proof',
        label: 'Citizen Identity Proof',
        description: 'Voter ID or Driving License',
        isMandatory: true,
      },
    ],
    deadlineInfo: {
      hasDeadline: false,
      applicationDeadline: null,
      isOngoing: true,
      fiscalYear: '2026-2027',
    },
    officialSource: {
      departmentAuthority: 'Urban Poverty Alleviation Division',
      ministryName: 'Ministry of Housing and Urban Affairs',
      officialPortalUrl: 'https://pmsvanidhi.mohua.gov.in',
      applicationUrl: 'https://pmsvanidhi.mohua.gov.in/Home/VendorRegistration',
      lastVerifiedDate: '2026-02-10T00:00:00Z',
    },
    tags: ['micro-credit', 'street-vendors', 'livelihood', 'urban', 'interest-subsidy'],
    isFeatured: true,
    popularityScore: 92,
    publishedAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-02-10T00:00:00Z',
    isSyntheticRecord: true,
  },
  {
    id: 'scheme-surya-ghar-003',
    slug: 'pm-surya-ghar-muft-bijli-yojna',
    title: 'PM Surya Ghar: Muft Bijli Yojana',
    shortCode: 'PM Surya Ghar',
    tagline: 'Solar rooftop subsidy up to Rs. 78,000 providing up to 300 free units monthly',
    summary:
      'National initiative promoting rooftop solar systems for residential households with central financial assistance of up to 60% of system cost.',
    detailedDescription:
      'Households receive direct capital subsidy: Rs. 30,000 for 1 kW systems, Rs. 60,000 for 2 kW systems, and Rs. 78,000 for systems of 3 kW or higher capacity. The program targets 10 million households across India.',
    category: 'energy_environment',
    jurisdiction: 'central',
    state: 'All India',
    targetAudience: ['Residential Homeowners', 'Independent House Owners', 'Apartment Societies'],
    benefits: [
      {
        type: 'capital_subsidy',
        title: 'Rooftop Solar Installation Subsidy',
        summary: 'Direct transfer subsidy ranging from Rs. 30,000 to Rs. 78,000 based on capacity',
        amountInInr: 78000,
        maxAmountInInr: 78000,
        disbursementFrequency: 'one_time',
      },
    ],
    eligibilityRules: [
      {
        criterionId: 'crit-sgy-01',
        field: 'areaType',
        label: 'Residential Ownership',
        description: 'Applicant must have legal residential electricity connection and roof space',
        operator: 'in',
        expectedValue: ['urban', 'rural', 'semi_urban'],
        isMandatory: true,
      },
    ],
    requiredDocuments: [
      {
        documentType: 'residence_proof',
        label: 'Recent Electricity Bill',
        description: 'Electricity bill within the last 6 months in consumer name',
        isMandatory: true,
      },
    ],
    deadlineInfo: {
      hasDeadline: false,
      applicationDeadline: null,
      isOngoing: true,
      fiscalYear: '2026-2027',
    },
    officialSource: {
      departmentAuthority: 'National Solar Rooftop Division',
      ministryName: 'Ministry of New and Renewable Energy',
      officialPortalUrl: 'https://pmsuryaghar.gov.in',
      applicationUrl: 'https://pmsuryaghar.gov.in/consumerRegistration',
      lastVerifiedDate: '2026-02-18T00:00:00Z',
    },
    tags: ['solar', 'energy', 'subsidy', 'green-power', 'residential'],
    isFeatured: true,
    popularityScore: 95,
    publishedAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-02-18T00:00:00Z',
    isSyntheticRecord: true,
  },
  {
    id: 'scheme-post-matric-004',
    slug: 'post-matric-scholarship-scheme',
    title: 'Post-Matric Scholarship for Scheduled Castes & Minorities',
    shortCode: 'Post-Matric SC',
    tagline: 'Comprehensive tuition and maintenance allowance for higher education',
    summary:
      'Financial assistance to students studying at post-matriculation or post-secondary stage to enable them to complete their higher education.',
    detailedDescription:
      'Covers complete compulsory non-refundable fees (tuition, examination, library) plus monthly academic allowances. Centrally sponsored scheme implemented in partnership with State Governments.',
    category: 'education',
    jurisdiction: 'joint',
    state: 'Uttar Pradesh',
    targetAudience: ['College Students', 'Vocational Trainees', 'Undergraduates', 'Postgraduates'],
    benefits: [
      {
        type: 'scholarship_stipend',
        title: 'Tuition Fee Reimbursement + Academic Allowance',
        summary: '100% mandatory tuition fee reimbursement plus up to Rs. 13,500 annual allowance',
        amountInInr: 25000,
        maxAmountInInr: 60000,
        disbursementFrequency: 'annual',
      },
    ],
    eligibilityRules: [
      {
        criterionId: 'crit-pms-edu-01',
        field: 'isStudent',
        label: 'Active Student Status',
        description: 'Must be actively enrolled in a recognized post-matric course',
        operator: 'equals',
        expectedValue: true,
        isMandatory: true,
      },
      {
        criterionId: 'crit-pms-edu-02',
        field: 'annualIncomeBracket',
        label: 'Family Annual Income Limit',
        description: 'Total family income must not exceed Rs. 2.5 Lakh per annum',
        operator: 'in',
        expectedValue: ['below_1_lakh', '1_to_2_5_lakh'],
        isMandatory: true,
      },
    ],
    requiredDocuments: [
      {
        documentType: 'caste_certificate',
        label: 'Caste Certificate',
        description: 'Valid digitally verifiable caste/community certificate',
        isMandatory: true,
      },
      {
        documentType: 'income_certificate',
        label: 'Annual Income Certificate',
        description: 'Income proof issued by competent revenue authority',
        isMandatory: true,
      },
      {
        documentType: 'education_certificate',
        label: 'Bonafide Student Certificate / Fee Receipt',
        description: 'Issued by registrar or principal of enrolled institution',
        isMandatory: true,
      },
    ],
    deadlineInfo: {
      hasDeadline: true,
      applicationDeadline: '2026-10-31T23:59:59Z',
      isOngoing: false,
      fiscalYear: '2026-2027',
      deadlineNotice: 'Current academic cycle closes on October 31. Verification by institutions closes November 15.',
    },
    officialSource: {
      departmentAuthority: 'Scholarship Division, Social Welfare Directorate',
      ministryName: 'Ministry of Social Justice and Empowerment',
      officialPortalUrl: 'https://scholarships.gov.in',
      applicationUrl: 'https://scholarships.gov.in/fresh',
      lastVerifiedDate: '2026-02-12T00:00:00Z',
    },
    tags: ['education', 'scholarship', 'higher-studies', 'tuition-waiver', 'sc-st'],
    isFeatured: false,
    popularityScore: 89,
    publishedAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-02-12T00:00:00Z',
    isSyntheticRecord: true,
  },
];
