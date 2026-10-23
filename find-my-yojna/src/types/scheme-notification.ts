/**
 * Find My Yojna — Pulse & Signals Domain Types (scheme-notification.ts)
 * Features: "Pulse" (Scheme monitoring) and "Signals" (Citizen alerts)
 */

import type {
  ISODateString,
  NotificationId,
  PriorityLevel,
  PulseUpdateId,
  SchemeId,
  UserId,
} from './common';

/* =========================================================================
 * Feature: "Pulse" — Supported Scheme Monitoring & Updates
 * ========================================================================= */

export type SchemeChangeType =
  | 'criteria_update'             // Eligibility rules changed
  | 'benefit_revision'            // Amount or perk updated
  | 'deadline_extension'          // Application deadline modified
  | 'portal_migration'            // Official application portal moved
  | 'document_requirement_change' // List of required certificates altered
  | 'budget_allocation_change'    // Funds refreshed or expanded
  | 'administrative_notice';      // Guidelines issued by ministry

export interface PulseSchemeUpdate {
  id: PulseUpdateId;
  schemeId: SchemeId;
  schemeTitle: string;
  changeType: SchemeChangeType;
  headline: string;
  changeSummary: string;
  detailedDiff?: {
    fieldChanged: string;
    previousValue: string;
    newValue: string;
  }[];
  impactLevel: PriorityLevel;
  sourceTimestamp: ISODateString;
  officialGazetteRef?: string;
  officialSourceUrl: string;
  effectiveDate: ISODateString;
  isSyntheticUpdate?: boolean;
}

/* =========================================================================
 * Feature: "Signals" — User Alerts & Notifications
 * ========================================================================= */

export type SignalCategory =
  | 'deadline_reminder'     // Approaching deadline for matched/saved scheme
  | 'eligibility_update'    // User newly eligible due to profile or rule change
  | 'application_status'    // State change on a tracked application
  | 'scheme_alert'          // Pulse update on a user-monitored scheme
  | 'trust_warning'         // Security advisory regarding reported scams
  | 'vault_readiness';      // Document expiry or missing certificate alert

export type DeliveryConfirmationStatus =
  | 'pending'      // Scheduled or dispatch in progress
  | 'delivered'    // Confirmed delivered to citizen device/channel
  | 'failed'       // Network or channel delivery failure
  | 'read'         // Explicitly acknowledged by citizen
  | 'in_app_only'; // Available within the in-app notification center

export interface SignalNotification {
  id: NotificationId;
  userId: UserId;
  category: SignalCategory;
  priority: PriorityLevel;
  title: string;
  message: string;
  relatedSchemeId?: SchemeId;
  relatedApplicationId?: string;
  
  /**
   * Action link to open inside Find My Yojna (e.g. /discover/pm-kisan)
   */
  actionTargetUri?: string;
  actionLabel?: string;

  /**
   * Read tracking state
   */
  isRead: boolean;
  readAt: ISODateString | null;

  /**
   * Delivery status is reported only when confirmed by provider/client
   */
  deliveryStatus: DeliveryConfirmationStatus;
  deliveredAt?: ISODateString | null;

  createdAt: ISODateString;
  expiresAt?: ISODateString | null;
  isSyntheticNotification?: boolean;
}
