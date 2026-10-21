/**
 * Find My Yojna — Synthetic Demonstration Document Records (mock-documents.ts)
 * Demonstrates document states in Vault: upload, extraction, user-confirmation, and verification.
 */

import type { DocumentRecord } from '../types/document-record';

export const MOCK_DOCUMENTS: DocumentRecord[] = [
  {
    id: 'doc-synth-001',
    userId: 'user-synth-001',
    fileName: 'income_certificate_2025_26.pdf',
    fileSizeBytes: 245760, // ~240 KB
    mimeType: 'application/pdf',
    category: 'income_certificate',
    customLabel: 'Annual Family Income Certificate',
    uploadState: 'uploaded',
    extractionState: 'extracted',
    userConfirmationState: 'confirmed',
    verificationState: 'verified_authentic',
    extractedFields: [
      {
        key: 'annual_income',
        label: 'Total Annual Income',
        extractedValue: 'Rs. 85,000',
        confirmedValue: 'Rs. 85,000',
        confidence: 0.98,
        isUserEdited: false,
      },
      {
        key: 'issuing_officer',
        label: 'Issuing Authority',
        extractedValue: 'Tehsildar, Sehore District',
        confirmedValue: 'Tehsildar, Sehore District',
        confidence: 0.95,
        isUserEdited: false,
      },
    ],
    issuingAuthority: 'Revenue Department, Govt of Madhya Pradesh',
    issuedDate: '2025-06-12T00:00:00Z',
    expiryDate: '2028-06-11T00:00:00Z',
    certificateIdentifierMasked: 'MP/REV/2025/XXXX49',
    createdAt: '2026-01-16T10:00:00Z',
    updatedAt: '2026-01-16T10:05:00Z',
    isSyntheticDocument: true,
  },
  {
    id: 'doc-synth-002',
    userId: 'user-synth-001',
    fileName: 'khasra_b1_land_record.pdf',
    fileSizeBytes: 524288, // 512 KB
    mimeType: 'application/pdf',
    category: 'land_record',
    customLabel: 'Land Record (Khasra B1)',
    uploadState: 'uploaded',
    extractionState: 'extracted',
    userConfirmationState: 'confirmed',
    verificationState: 'verified_authentic',
    extractedFields: [
      {
        key: 'parcel_area_hectares',
        label: 'Land Area',
        extractedValue: '1.24 Hectares',
        confirmedValue: '1.24 Hectares',
        confidence: 0.96,
        isUserEdited: false,
      },
      {
        key: 'land_use_type',
        label: 'Land Use',
        extractedValue: 'Cultivable Irrigated',
        confirmedValue: 'Cultivable Irrigated',
        confidence: 0.92,
        isUserEdited: false,
      },
    ],
    issuingAuthority: 'Land Records Management System (Bhu-Abhilekh)',
    issuedDate: '2025-08-20T00:00:00Z',
    certificateIdentifierMasked: 'KH/2025/XXXX82',
    createdAt: '2026-01-16T10:15:00Z',
    updatedAt: '2026-01-16T10:20:00Z',
    isSyntheticDocument: true,
  },
  {
    id: 'doc-synth-003',
    userId: 'user-synth-002',
    fileName: 'bonafide_student_certificate.jpg',
    fileSizeBytes: 314572, // ~307 KB
    mimeType: 'image/jpeg',
    category: 'education_certificate',
    customLabel: 'College Enrollment Bonafide',
    uploadState: 'uploaded',
    extractionState: 'extracted',
    userConfirmationState: 'unconfirmed',
    verificationState: 'unverified',
    extractedFields: [
      {
        key: 'institution_name',
        label: 'Institution',
        extractedValue: 'Lucknow University',
        confidence: 0.88,
        isUserEdited: false,
      },
      {
        key: 'course_year',
        label: 'Current Year',
        extractedValue: 'B.Sc. Year 2',
        confidence: 0.84,
        isUserEdited: false,
      },
    ],
    issuingAuthority: 'Office of the Registrar, University Campus',
    issuedDate: '2025-09-01T00:00:00Z',
    createdAt: '2026-02-02T14:00:00Z',
    updatedAt: '2026-02-02T14:02:00Z',
    isSyntheticDocument: true,
  },
];
