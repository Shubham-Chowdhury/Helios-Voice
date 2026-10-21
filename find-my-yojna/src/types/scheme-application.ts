/**
 * Find My Yojna — Application Tracking Domain Types (scheme-application.ts)
 * Feature: "Track" (Application guidance and progress)
 */

import type {
  ApplicationId,
  ISODateString,
  SchemeId,
  UserId,
} from './common';

export type ApplicationStatus =
  | 'draft'                  // Citizen preparing documents & details
  | 'submitted'              // Transmitted to official departmental portal
  | 'under_review'           // Scrutiny by desk officer
  | 'document_verification'  // Field or physical document inspection
  | 'approved'               // Sanction order issued
  | 'rejected'               // Rejected with official grounds
  | 'disbursed';             // DBT benefit deposited or certificate delivered

export type TimelineStepStatus = 'pending' | 'in_progress' | 'completed' | 'blocked' | 'skipped';

export interface ApplicationTimelineStep {
  stepId: string;
  stepNumber: number;
  title: string;
  description: string;
  status: TimelineStepStatus;
  startedAt?: ISODateString | null;
  completedAt?: ISODateString | null;
  officerRemarks?: string;
  actionRequiredByCitizen?: string;
}

export interface MissingRequirementItem {
  id: string;
  requirementName: string;
  category: 'document' | 'biometric_visit' | 'self_declaration' | 'profile_field';
  description: string;
  resolutionGuidance: string;
  isBlocking: boolean;
  resolvedAt?: ISODateString | null;
}

export interface UserConfirmationCheckpoints {
  /**
   * Explicit citizen acknowledgement that submission has taken place on the official portal
   */
  hasUserConfirmedSubmission: boolean;
  submissionConfirmedAt?: ISODateString | null;

  /**
   * Explicit citizen acknowledgement that approval has been granted
   */
  hasUserConfirmedApproval: boolean;
  approvalConfirmedAt?: ISODateString | null;

  /**
   * Explicit citizen acknowledgement that funds or benefits have been received
   */
  hasUserConfirmedDisbursement: boolean;
  disbursementConfirmedAt?: ISODateString | null;
}

export interface SchemeApplicationRecord {
  id: ApplicationId;
  userId: UserId;
  schemeId: SchemeId;
  schemeTitle: string;
  officialReferenceNumber?: string;
  
  // Status lifecycle
  currentStatus: ApplicationStatus;
  statusLabel: string;
  statusDescription: string;
  lastStatusSyncAt: ISODateString;

  // Timeline & Guided Stages
  timeline: ApplicationTimelineStep[];

  // Missing or pending citizen actions
  missingRequirements: MissingRequirementItem[];

  // Explicit user confirmation state
  confirmationCheckpoints: UserConfirmationCheckpoints;

  // Official portal reference
  officialTrackingUrl?: string;
  nodalOfficeAddress?: string;
  helplinePhone?: string;

  appliedAt?: ISODateString;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  isSyntheticApplication?: boolean;
}
