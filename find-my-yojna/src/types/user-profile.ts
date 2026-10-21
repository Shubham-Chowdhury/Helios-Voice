/**
 * Find My Yojna — Profile Domain Types (user-profile.ts)
 * Feature: "You" (Personal profile and preferences)
 *
 * PRIVACY NOTICE:
 * Find My Yojna does NOT request, store, or process Aadhaar numbers, bank account numbers,
 * IFSC credentials, OTPs, or biometric identifiers. Only voluntary demographic criteria
 * required for scheme eligibility calculation are captured.
 */

import type { ISODateString, IndianStateOrUT, SupportedLanguage, UserId } from './common';

export type GenderOption = 'female' | 'male' | 'transgender' | 'prefer_not_to_say';

export type SocialCategory = 'general' | 'obc' | 'sc' | 'st' | 'minority' | 'other';

export type AreaType = 'rural' | 'urban' | 'semi_urban';

export type OccupationType =
  | 'smallholder_farmer'
  | 'agricultural_laborer'
  | 'artisan_craftsperson'
  | 'street_vendor_micro_entrepreneur'
  | 'gig_worker'
  | 'student'
  | 'unemployed_jobseeker'
  | 'salaried_employee'
  | 'homemaker'
  | 'retired_senior'
  | 'other';

export type AnnualIncomeBracket =
  | 'below_1_lakh'       // < 100,000 INR
  | '1_to_2_5_lakh'      // 100,000 - 250,000 INR
  | '2_5_to_5_lakh'      // 250,000 - 500,000 INR
  | '5_to_8_lakh'        // 500,000 - 800,000 INR (e.g. OBC Creamy layer threshold)
  | 'above_8_lakh';      // > 800,000 INR

export type MaritalStatus = 'single' | 'married' | 'widowed' | 'divorced' | 'separated';

export type LandHoldingCategory =
  | 'landless'
  | 'marginal' // Up to 1 hectare
  | 'small'    // 1 to 2 hectares
  | 'medium'   // 2 to 10 hectares
  | 'large';   // Above 10 hectares

export interface NotificationPreferences {
  enableInApp: boolean;
  enableEmail: boolean;
  enableSms: boolean;
  frequency: 'immediate' | 'daily_digest' | 'weekly_summary';
  notifyOnDeadlineApproaching: boolean;
  notifyOnSchemeUpdate: boolean;
  notifyOnStatusChange: boolean;
  notifyOnSecurityAlert: boolean;
}

export interface ConsentRecord {
  hasConsentedToEligibilityMatching: boolean;
  hasConsentedToDocumentAnalysis: boolean;
  hasConsentedToAnonymousAnalytics: boolean;
  allowDataRetentionForContinuousMatching: boolean;
  consentTimestamp: ISODateString;
  consentVersion: string;
}

export interface UserDemographics {
  age?: number;
  gender?: GenderOption;
  state: IndianStateOrUT;
  district?: string;
  areaType?: AreaType;
  occupation: OccupationType;
  annualIncomeBracket: AnnualIncomeBracket;
  socialCategory?: SocialCategory;
  isPersonWithDisability?: boolean;
  disabilityPercentage?: number;
  isStudent?: boolean;
  highestEducationLevel?: string;
  maritalStatus?: MaritalStatus;
  landHolding?: LandHoldingCategory;
  hasMinorChildren?: boolean;
  minorChildrenCount?: number;
}

export interface UserProfile {
  id: UserId;
  displayName: string;
  email?: string;
  phoneNumberMasked?: string; // Fictional or masked (e.g., "+91 XXXXX 12345"), never raw unmasked credentials
  demographics: UserDemographics;
  preferredLanguage: SupportedLanguage;
  notificationPreferences: NotificationPreferences;
  consent: ConsentRecord;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  
  /**
   * Identifies fictional demonstration personas versus real sessions.
   */
  isSyntheticDemoProfile?: boolean;
}
