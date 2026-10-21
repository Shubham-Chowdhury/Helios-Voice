/**
 * Find My Yojna — Profile Service (profile-service.ts)
 * Feature: "You" (Personal profile and preferences)
 *
 * Implements IProfileService contract with distinct HTTP production service
 * and offline/development mock adapter.
 */

import type { UserProfile } from '../types/user-profile';
import type { ApiResponse } from '../types/api-response';
import type { UserId } from '../types/common';
import { apiClient, FmyApiClient } from './api-client';
import { MOCK_PROFILES } from '../data/mock-profiles';

export interface IProfileService {
  getProfile(userId: UserId): Promise<ApiResponse<UserProfile>>;
  updateProfile(userId: UserId, updates: Partial<UserProfile>): Promise<ApiResponse<UserProfile>>;
  recordConsent(userId: UserId, consentData: UserProfile['consent']): Promise<ApiResponse<boolean>>;
}

/**
 * Production implementation communicating with FastAPI /users endpoints
 */
export class HttpProfileService implements IProfileService {
  constructor(private readonly client: FmyApiClient = apiClient) {}

  public async getProfile(userId: UserId): Promise<ApiResponse<UserProfile>> {
    return this.client.get<UserProfile>(`/profiles/${userId}`);
  }

  public async updateProfile(
    userId: UserId,
    updates: Partial<UserProfile>
  ): Promise<ApiResponse<UserProfile>> {
    return this.client.patch<UserProfile>(`/profiles/${userId}`, updates);
  }

  public async recordConsent(
    userId: UserId,
    consentData: UserProfile['consent']
  ): Promise<ApiResponse<boolean>> {
    return this.client.post<boolean>(`/profiles/${userId}/consent`, consentData);
  }
}

/**
 * Mock adapter for offline testing, local storybook, and prototype verification
 */
export class MockProfileService implements IProfileService {
  private profiles: Map<string, UserProfile>;

  constructor(initialData: UserProfile[] = MOCK_PROFILES) {
    this.profiles = new Map(initialData.map((p) => [p.id, { ...p }]));
  }

  public async getProfile(userId: UserId): Promise<ApiResponse<UserProfile>> {
    await this.delay(120);
    const profile = this.profiles.get(userId);
    if (!profile) {
      return {
        success: false,
        data: null,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: `User profile '${userId}' was not found in mock store.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    return { success: true, data: { ...profile }, error: null };
  }

  public async updateProfile(
    userId: UserId,
    updates: Partial<UserProfile>
  ): Promise<ApiResponse<UserProfile>> {
    await this.delay(150);
    const existing = this.profiles.get(userId);
    if (!existing) {
      return {
        success: false,
        data: null,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: `Cannot update non-existent profile '${userId}'.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    const updated: UserProfile = {
      ...existing,
      ...updates,
      demographics: {
        ...existing.demographics,
        ...(updates.demographics || {}),
      },
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(userId, updated);
    return { success: true, data: { ...updated }, error: null };
  }

  public async recordConsent(
    userId: UserId,
    consentData: UserProfile['consent']
  ): Promise<ApiResponse<boolean>> {
    await this.delay(100);
    const profile = this.profiles.get(userId);
    if (!profile) {
      return {
        success: false,
        data: null,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: `Cannot record consent for non-existent profile '${userId}'.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    profile.consent = { ...consentData };
    profile.updatedAt = new Date().toISOString();
    return { success: true, data: true, error: null };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
