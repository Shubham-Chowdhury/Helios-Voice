/**
 * Find My Yojna — Pulse Monitoring Service (pulse-service.ts)
 * Feature: "Pulse" (Supported scheme monitoring and updates)
 *
 * Implements IPulseService contract with distinct HTTP production service
 * and offline/development mock adapter.
 */

import type { PulseSchemeUpdate } from '../types/scheme-notification';
import type { ApiResponse } from '../types/api-response';
import type { PulseUpdateId, SchemeId } from '../types/common';
import { apiClient, FmyApiClient } from './api-client';
import { MOCK_PULSE_UPDATES } from '../data/mock-pulse';

export interface IPulseService {
  listUpdates(schemeId?: SchemeId): Promise<ApiResponse<PulseSchemeUpdate[]>>;
  getUpdate(updateId: PulseUpdateId): Promise<ApiResponse<PulseSchemeUpdate>>;
}

/**
 * Production implementation communicating with FastAPI /pulse endpoints
 */
export class HttpPulseService implements IPulseService {
  constructor(private readonly client: FmyApiClient = apiClient) {}

  public async listUpdates(schemeId?: SchemeId): Promise<ApiResponse<PulseSchemeUpdate[]>> {
    return this.client.get<PulseSchemeUpdate[]>('/pulse/updates', { scheme_id: schemeId });
  }

  public async getUpdate(updateId: PulseUpdateId): Promise<ApiResponse<PulseSchemeUpdate>> {
    return this.client.get<PulseSchemeUpdate>(`/pulse/updates/${updateId}`);
  }
}

/**
 * Mock adapter for offline testing and demonstration
 */
export class MockPulseService implements IPulseService {
  private updates: PulseSchemeUpdate[];

  constructor(initialData: PulseSchemeUpdate[] = MOCK_PULSE_UPDATES) {
    this.updates = [...initialData];
  }

  public async listUpdates(schemeId?: SchemeId): Promise<ApiResponse<PulseSchemeUpdate[]>> {
    await this.delay(90);
    if (schemeId) {
      const filtered = this.updates.filter((u) => u.schemeId === schemeId);
      return { success: true, data: filtered, error: null };
    }
    return { success: true, data: [...this.updates], error: null };
  }

  public async getUpdate(updateId: PulseUpdateId): Promise<ApiResponse<PulseSchemeUpdate>> {
    await this.delay(70);
    const update = this.updates.find((u) => u.id === updateId);
    if (!update) {
      return {
        success: false,
        data: null,
        error: {
          code: 'PULSE_UPDATE_NOT_FOUND',
          message: `Pulse update with ID '${updateId}' not found.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    return { success: true, data: { ...update }, error: null };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
