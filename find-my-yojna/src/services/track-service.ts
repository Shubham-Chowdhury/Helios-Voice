/**
 * Find My Yojna — Application Track Service (track-service.ts)
 * Feature: "Track" (Application guidance and progress)
 *
 * Implements ITrackService contract with distinct HTTP production service
 * and offline/development mock adapter.
 */

import type {
  SchemeApplicationRecord,
  UserConfirmationCheckpoints,
} from '../types/scheme-application';
import type { ApiResponse } from '../types/api-response';
import type { ApplicationId, UserId } from '../types/common';
import { apiClient, FmyApiClient } from './api-client';
import { MOCK_APPLICATIONS } from '../data/mock-track';

export interface ITrackService {
  listApplications(userId: UserId): Promise<ApiResponse<SchemeApplicationRecord[]>>;
  getApplication(applicationId: ApplicationId): Promise<ApiResponse<SchemeApplicationRecord>>;
  confirmCheckpoint(
    applicationId: ApplicationId,
    checkpoint: keyof UserConfirmationCheckpoints
  ): Promise<ApiResponse<SchemeApplicationRecord>>;
}

/**
 * Production implementation communicating with FastAPI /track endpoints
 */
export class HttpTrackService implements ITrackService {
  constructor(private readonly client: FmyApiClient = apiClient) {}

  public async listApplications(userId: UserId): Promise<ApiResponse<SchemeApplicationRecord[]>> {
    return this.client.get<SchemeApplicationRecord[]>('/track/applications', {
      user_id: userId,
    });
  }

  public async getApplication(applicationId: ApplicationId): Promise<ApiResponse<SchemeApplicationRecord>> {
    return this.client.get<SchemeApplicationRecord>(`/track/applications/${applicationId}`);
  }

  public async confirmCheckpoint(
    applicationId: ApplicationId,
    checkpoint: keyof UserConfirmationCheckpoints
  ): Promise<ApiResponse<SchemeApplicationRecord>> {
    return this.client.post<SchemeApplicationRecord>(
      `/track/applications/${applicationId}/checkpoints`,
      { checkpoint }
    );
  }
}

/**
 * Mock adapter for offline testing and tracking demonstration
 */
export class MockTrackService implements ITrackService {
  private applications: Map<string, SchemeApplicationRecord>;

  constructor(initialData: SchemeApplicationRecord[] = MOCK_APPLICATIONS) {
    this.applications = new Map(initialData.map((a) => [a.id, { ...a }]));
  }

  public async listApplications(userId: UserId): Promise<ApiResponse<SchemeApplicationRecord[]>> {
    await this.delay(100);
    const userApps = Array.from(this.applications.values()).filter(
      (a) => a.userId === userId
    );
    return { success: true, data: userApps, error: null };
  }

  public async getApplication(applicationId: ApplicationId): Promise<ApiResponse<SchemeApplicationRecord>> {
    await this.delay(80);
    const app = this.applications.get(applicationId);
    if (!app) {
      return {
        success: false,
        data: null,
        error: {
          code: 'APPLICATION_NOT_FOUND',
          message: `Application with ID '${applicationId}' not found.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    return { success: true, data: { ...app }, error: null };
  }

  public async confirmCheckpoint(
    applicationId: ApplicationId,
    checkpoint: keyof UserConfirmationCheckpoints
  ): Promise<ApiResponse<SchemeApplicationRecord>> {
    await this.delay(120);
    const app = this.applications.get(applicationId);
    if (!app) {
      return {
        success: false,
        data: null,
        error: {
          code: 'APPLICATION_NOT_FOUND',
          message: `Cannot confirm checkpoint on missing application '${applicationId}'.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }

    const updatedCheckpoints: UserConfirmationCheckpoints = {
      ...app.confirmationCheckpoints,
      [checkpoint]: true,
    };

    const updated: SchemeApplicationRecord = {
      ...app,
      confirmationCheckpoints: updatedCheckpoints,
      updatedAt: new Date().toISOString(),
    };

    this.applications.set(applicationId, updated);
    return { success: true, data: updated, error: null };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
