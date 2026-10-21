# Find My Yojna — Data Models & Schemas

## 1. Domain Modeling Philosophy

Find My Yojna manages citizen interactions with welfare schemes through strongly typed TypeScript domain models. The schemas are aligned with:

1. **Constitutional & Administrative Geography:** State/UT catalogs (`IndianState`), Central vs. State jurisdiction.
2. **Citizen Privacy by Design:** Strict isolation of PII. Never store raw unredacted national identifiers (Aadhaar, PAN) directly; synthetic demonstrators explicitly mark mock records.
3. **Four Canonical Match States:** High-fidelity eligibility assessment.
4. **Four Canonical TrustScan States:** Anti-fraud & fact-checking verdict taxonomy.

---

## 2. Canonical State Taxonomies

### Match Eligibility Status
Every scheme evaluation yields one of 4 deterministic states:

```typescript
export type MatchEligibilityStatus =
  | 'eligible'           // Citizen satisfies 100% of mandatory criteria
  | 'ineligible'         // Citizen fails one or more hard criteria
  | 'partially_eligible' // Satisfies baseline, but secondary conditions required
  | 'needs_more_info';   // Missing demographic or income parameters
```

### TrustScan Verification Status
Fact-checking verdicts for government notices, viral social media messages, and URLs:

```typescript
export type TrustScanStatus =
  | 'verified'   // Validated against gazette notification or official ministry portal
  | 'fake'       // Confirmed fraud/phishing or false claim (e.g. fake subsidy links)
  | 'warning'    // Contains misleading elements or expired application deadlines
  | 'unverified';// Inconclusive evidence; manual officer review required
```

### Application Progress Lifecycle
Application tracking pipeline states:

```typescript
export type ApplicationStatus =
  | 'draft'            // Incomplete application saved locally
  | 'submitted'        // Submitted to department portal
  | 'under_review'     // Administrative scrutiny underway
  | 'documents_needed' // Scrutiny officer requested additional proof
  | 'approved'         // Sanction order issued
  | 'rejected'         // Ineligible or failed document verification
  | 'disbursed';       // Direct Benefit Transfer (DBT) credited
```

---

## 3. Core Domain Entities

### 1. Government Scheme (`YojnaScheme`)
Defines the structure of a welfare scheme in Find My Yojna:

```typescript
export interface YojnaScheme {
  id: SchemeId;
  slug: string;
  title: string;
  titleVernacular?: Record<string, string>; // e.g. { hi: "आयुष्मान भारत", te: "ఆయుష్మాన్ భారత్" }
  tagline: string;
  ministry: string;
  department?: string;
  jurisdiction: 'central' | 'state' | 'joint';
  applicableStates?: IndianState[];
  category: SchemeCategory;
  summary: string;
  benefits: SchemeBenefit[];
  criteria: SchemeCriteriaRule[];
  requiredDocuments: SchemeDocumentRequirement[];
  applicationDeadline?: string; // ISO 8601 or null if perpetual
  isPerpetual: boolean;
  officialLinks: SchemeOfficialLink[];
  tags: string[];
  lastAmendedAt: string;
  isPopular?: boolean;
  featuredImageUrl?: string;
}
```

### 2. Citizen Profile (`UserProfile`)
Models user demographics, household income, and accessibility settings:

```typescript
export interface UserProfile {
  id: UserId;
  fullName: string;
  avatarUrl?: string;
  phoneMasked?: string;       // e.g. "+91 98*** **321"
  state: IndianState;
  district?: string;
  pincode?: string;
  demographics: UserDemographics;
  incomeDetails: UserIncomeDetails;
  preferences: UserPreferences;
  isSynthetic?: boolean;
}

export interface UserDemographics {
  age: number;
  gender: 'male' | 'female' | 'transgender' | 'prefer_not_to_say';
  occupationCategory: 'farmer' | 'student' | 'salaried' | 'self_employed' | 'unemployed' | 'homemaker' | 'senior_citizen';
  socialCategory: 'general' | 'obc' | 'sc' | 'st' | 'minority';
  isDifferentlyAbled: boolean;
  disabilityPercentage?: number;
  isBPLCardHolder: boolean;
  isRegisteredWorker: boolean;
}

export interface UserIncomeDetails {
  annualHouseholdIncome: number; // in INR (₹)
  incomeCertificateVerified: boolean;
  primarySourceOfLivelihood: string;
}
```

### 3. Eligibility Evaluation Result (`EligibilityResult`)
```typescript
export interface EligibilityResult {
  schemeId: SchemeId;
  schemeTitle: string;
  status: MatchEligibilityStatus;
  overallScore: number; // 0 to 100 percentage
  evaluatedAt: string;
  passedCriteria: CriterionEvaluation[];
  failedCriteria: CriterionEvaluation[];
  missingCriteria: CriterionEvaluation[];
  recommendedActions: string[];
  estimatedBenefitsValue?: string; // e.g. "₹5,00,000 / year"
}
```

### 4. Vault Document (`DocumentRecord`)
Encrypted digital document stored in the user's Vault:

```typescript
export interface DocumentRecord {
  id: DocumentId;
  userId: UserId;
  documentType: DocumentType; // 'aadhaar_redacted' | 'pan' | 'ration_card' | 'income_cert' | ...
  title: string;
  fileFormat: 'pdf' | 'jpg' | 'png';
  fileSize: number; // in bytes
  verificationStatus: VerificationStatus; // 'verified' | 'pending' | 'rejected'
  uploadedAt: string;
  expiresAt?: string;
  extractedFields?: OcrExtractedField[];
  isSynthetic?: boolean;
}
```

### 5. TrustScan Report (`SchemeVerificationReport`)
Fact-check evidence report:

```typescript
export interface SchemeVerificationReport {
  id: string;
  queryOrClaim: string;
  queryType: 'url' | 'message' | 'document' | 'scheme_name';
  status: TrustScanStatus;
  confidenceScore: number; // 0 to 100
  evaluatedAt: string;
  verdictTitle: string;
  verdictExplanation: string;
  officialPortalUrl?: string;
  evidence: VerificationEvidence[];
  safetyTips: string[];
}
```

---

## 4. Synthetic Demonstrators & Privacy

All demonstration datasets in `src/data/`:
1. Are marked with `isSynthetic: true` or `isSyntheticRecord: true`.
2. Do not contain live Aadhaar or real bank account numbers.
3. Feature real government schemes (Ayushman Bharat, PM-KISAN, PM Awas Yojna, Atal Pension Yojna, Beti Bachao Beti Padhao) with authentic criteria, benefits, and verified government portal links (`gov.in` / `nic.in`).
