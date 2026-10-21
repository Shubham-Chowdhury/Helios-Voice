/**
 * Find My Yojna — Document Vault Service (document-service.ts)
 * Feature: "Vault" (Document organization)
 *
 * Implements IDocumentService contract with distinct HTTP production service
 * and offline/development mock adapter.
 */

import type { DocumentRecord } from '../types/document-record';
import type { ApiResponse } from '../types/api-response';
import type { DocumentId, UserId } from '../types/common';
import { apiClient, FmyApiClient } from './api-client';
import { MOCK_DOCUMENTS } from '../data/mock-documents';

export interface IDocumentService {
  listDocuments(userId: UserId): Promise<ApiResponse<DocumentRecord[]>>;
  getDocument(documentId: DocumentId): Promise<ApiResponse<DocumentRecord>>;
  uploadDocumentMetadata(metadata: Partial<DocumentRecord>): Promise<ApiResponse<DocumentRecord>>;
  confirmExtractedFields(
    documentId: DocumentId,
    confirmedFields: Record<string, string>
  ): Promise<ApiResponse<DocumentRecord>>;
  deleteDocument(documentId: DocumentId): Promise<ApiResponse<boolean>>;
}

/**
 * Production implementation communicating with FastAPI /vault endpoints
 */
export class HttpDocumentService implements IDocumentService {
  constructor(private readonly client: FmyApiClient = apiClient) {}

  public async listDocuments(userId: UserId): Promise<ApiResponse<DocumentRecord[]>> {
    return this.client.get<DocumentRecord[]>('/vault/documents', { user_id: userId });
  }

  public async getDocument(documentId: DocumentId): Promise<ApiResponse<DocumentRecord>> {
    return this.client.get<DocumentRecord>(`/vault/documents/${documentId}`);
  }

  public async uploadDocumentMetadata(
    metadata: Partial<DocumentRecord>
  ): Promise<ApiResponse<DocumentRecord>> {
    return this.client.post<DocumentRecord>('/vault/documents/metadata', metadata);
  }

  public async confirmExtractedFields(
    documentId: DocumentId,
    confirmedFields: Record<string, string>
  ): Promise<ApiResponse<DocumentRecord>> {
    return this.client.post<DocumentRecord>(`/vault/documents/${documentId}/confirm`, {
      fields: confirmedFields,
    });
  }

  public async deleteDocument(documentId: DocumentId): Promise<ApiResponse<boolean>> {
    return this.client.delete<boolean>(`/vault/documents/${documentId}`);
  }
}

/**
 * Mock adapter for offline testing and Vault UI prototyping
 */
export class MockDocumentService implements IDocumentService {
  private documents: Map<string, DocumentRecord>;

  constructor(initialData: DocumentRecord[] = MOCK_DOCUMENTS) {
    this.documents = new Map(initialData.map((d) => [d.id, { ...d }]));
  }

  public async listDocuments(userId: UserId): Promise<ApiResponse<DocumentRecord[]>> {
    await this.delay(120);
    const userDocs = Array.from(this.documents.values()).filter(
      (d) => d.userId === userId
    );
    return { success: true, data: userDocs, error: null };
  }

  public async getDocument(documentId: DocumentId): Promise<ApiResponse<DocumentRecord>> {
    await this.delay(80);
    const doc = this.documents.get(documentId);
    if (!doc) {
      return {
        success: false,
        data: null,
        error: {
          code: 'DOCUMENT_NOT_FOUND',
          message: `Document with ID '${documentId}' not found in Vault.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    return { success: true, data: { ...doc }, error: null };
  }

  public async uploadDocumentMetadata(
    metadata: Partial<DocumentRecord>
  ): Promise<ApiResponse<DocumentRecord>> {
    await this.delay(200);
    const id = `doc-synth-${Date.now()}`;
    const newDoc: DocumentRecord = {
      id,
      userId: metadata.userId || 'user-synth-001',
      fileName: metadata.fileName || 'uploaded_document.pdf',
      fileSizeBytes: metadata.fileSizeBytes || 102400,
      mimeType: metadata.mimeType || 'application/pdf',
      category: metadata.category || 'other',
      customLabel: metadata.customLabel,
      uploadState: 'uploaded',
      extractionState: 'processing',
      userConfirmationState: 'unconfirmed',
      verificationState: 'unverified',
      extractedFields: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isSyntheticDocument: true,
    };
    this.documents.set(id, newDoc);
    return { success: true, data: newDoc, error: null };
  }

  public async confirmExtractedFields(
    documentId: DocumentId,
    confirmedFields: Record<string, string>
  ): Promise<ApiResponse<DocumentRecord>> {
    await this.delay(140);
    const existing = this.documents.get(documentId);
    if (!existing) {
      return {
        success: false,
        data: null,
        error: {
          code: 'DOCUMENT_NOT_FOUND',
          message: `Cannot confirm non-existent document '${documentId}'.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }

    const updatedFields = existing.extractedFields.map((field) => {
      if (confirmedFields[field.key] !== undefined) {
        return {
          ...field,
          confirmedValue: confirmedFields[field.key],
          isUserEdited: confirmedFields[field.key] !== field.extractedValue,
        };
      }
      return field;
    });

    const updated: DocumentRecord = {
      ...existing,
      extractedFields: updatedFields,
      userConfirmationState: 'confirmed',
      updatedAt: new Date().toISOString(),
    };

    this.documents.set(documentId, updated);
    return { success: true, data: updated, error: null };
  }

  public async deleteDocument(documentId: DocumentId): Promise<ApiResponse<boolean>> {
    await this.delay(100);
    const existed = this.documents.delete(documentId);
    if (!existed) {
      return {
        success: false,
        data: null,
        error: {
          code: 'DOCUMENT_NOT_FOUND',
          message: `Cannot delete non-existent document '${documentId}'.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    return { success: true, data: true, error: null };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
