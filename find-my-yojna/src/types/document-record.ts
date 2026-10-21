/**
 * Find My Yojna — Document Domain Types (document-record.ts)
 * Feature: "Vault" (Document organization)
 *
 * STORAGE & PRIVACY DIRECTIVE:
 * Raw binary documents and decrypted sensitive data must NEVER be stored in
 * browser local storage or session storage. Only secure temporary object URLs or
 * verified metadata tokens are held in client state.
 */

import type { DocumentId, ISODateString, UserId } from './common';

export type DocumentCategory =
  | 'identity_proof'       // Voter ID, PAN, Driving Licence (never Aadhaar raw numbers)
  | 'residence_proof'      // Electricity bill, domicile certificate
  | 'income_certificate'   // Tehsildar issued income proof
  | 'caste_certificate'    // Community / Category certificate
  | 'education_certificate'// Marksheet, enrollment letter
  | 'land_record'          // RoR / Khasra / Khatoni extract
  | 'disability_certificate' // UDID card / Medical board certificate
  | 'bank_passbook_copy'   // Passbook front page (masked)
  | 'ration_card'          // NFSA / State ration card
  | 'occupation_proof'     // Vendor registration, artisan card
  | 'other';

export type DocumentUploadState = 'idle' | 'uploading' | 'uploaded' | 'failed';

export type DocumentExtractionState =
  | 'unprocessed'
  | 'processing'
  | 'extracted'
  | 'extraction_failed';

export type DocumentUserConfirmationState =
  | 'unconfirmed' // OCR extracted, citizen has not reviewed
  | 'confirmed'   // Citizen validated the extracted details
  | 'rejected';   // Citizen flagged the extraction as inaccurate

export type DocumentVerificationState =
  | 'unverified'           // No automated / authority check performed
  | 'verification_pending' // Check in flight with issuing authority API
  | 'verified_authentic'   // Digitally signed / checksum verified against issuing authority
  | 'inconclusive';        // Unable to establish definitive validity

export interface ExtractedFieldAttribute {
  key: string;
  label: string;
  extractedValue: string;
  confirmedValue?: string;
  confidence: number; // 0 to 1
  isUserEdited: boolean;
}

export interface DocumentRecord {
  id: DocumentId;
  userId: UserId;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  category: DocumentCategory;
  customLabel?: string;
  
  // Lifecyle States
  uploadState: DocumentUploadState;
  extractionState: DocumentExtractionState;
  userConfirmationState: DocumentUserConfirmationState;
  verificationState: DocumentVerificationState;

  // Extracted attributes
  extractedFields: ExtractedFieldAttribute[];

  // Issuing authority metadata
  issuingAuthority?: string;
  issuedDate?: ISODateString;
  expiryDate?: ISODateString | null;
  certificateIdentifierMasked?: string;

  createdAt: ISODateString;
  updatedAt: ISODateString;
  isSyntheticDocument?: boolean;
}
