/**
 * Find My Yojna — Eligibility Matching Service (eligibility-service.ts)
 * Feature: "Match" (Eligibility matching)
 *
 * Implements IEligibilityService contract with distinct HTTP production service
 * and offline/development mock adapter.
 */

import type { SchemeEligibilityMatch } from '../types/eligibility-result';
import type { ApiResponse } from '../types/api-response';
import type { SchemeId } from '../types/common';
import type { UserDemographics } from '../types/user-profile';
import { apiClient, FmyApiClient } from './api-client';
import { MOCK_ELIGIBILITY_RESULTS } from '../data/mock-eligibility';

export interface IEligibilityService {
  evaluateEligibility(
    schemeId: SchemeId,
    demographics: UserDemographics
  ): Promise<ApiResponse<SchemeEligibilityMatch>>;

  batchEvaluate(
    schemeIds: SchemeId[],
    demographics: UserDemographics
  ): Promise<ApiResponse<SchemeEligibilityMatch[]>>;
}

/**
 * Production implementation communicating with FastAPI /matching endpoints
 */
export class HttpEligibilityService implements IEligibilityService {
  constructor(private readonly client: FmyApiClient = apiClient) {}

  public async evaluateEligibility(
    schemeId: SchemeId,
    demographics: UserDemographics
  ): Promise<ApiResponse<SchemeEligibilityMatch>> {
    return this.client.post<SchemeEligibilityMatch>(`/matching/evaluate/${schemeId}`, {
      demographics,
    });
  }

  public async batchEvaluate(
    schemeIds: SchemeId[],
    demographics: UserDemographics
  ): Promise<ApiResponse<SchemeEligibilityMatch[]>> {
    return this.client.post<SchemeEligibilityMatch[]>('/matching/batch-evaluate', {
      scheme_ids: schemeIds,
      demographics,
    });
  }
}

/**
 * Mock adapter for offline testing and demonstration
 */
export class MockEligibilityService implements IEligibilityService {
  private results: SchemeEligibilityMatch[];

  constructor(initialData: SchemeEligibilityMatch[] = MOCK_ELIGIBILITY_RESULTS) {
    this.results = [...initialData];
  }

  public async evaluateEligibility(
    schemeId: SchemeId,
    _demographics: UserDemographics
  ): Promise<ApiResponse<SchemeEligibilityMatch>> {
    await this.delay(180);
    const match = this.results.find((r) => r.schemeId === schemeId);
    if (!match) {
      // Generate default neutral evaluation if not in pre-baked set
      return {
        success: true,
        data: {
          schemeId,
          schemeTitle: 'Evaluated Scheme',
          state: 'insufficient_information',
          confidenceScore: 50,
          summaryReasons: ['Additional demographic attributes needed to establish match certainty.'],
          evaluatedCriteria: [],
          missingInformation: [
            {
              fieldKey: 'general_income_verification',
              fieldLabel: 'Income Verification',
              promptQuestion: 'Is your annual income within scheme eligibility bounds?',
              whyNeeded: 'Required for central criteria compliance check.',
              suggestedInputType: 'select',
              impactOnMatch: 'high',
            },
          ],
          recommendedAction: 'Complete additional fields in You profile.',
          evaluatedAt: new Date().toISOString(),
          engineVersion: '2.4.0-nova-mock',
          isSyntheticEvaluation: true,
        },
        error: null,
      };
    }
    return { success: true, data: { ...match }, error: null };
  }

  public async batchEvaluate(
    schemeIds: SchemeId[],
    demographics: UserDemographics
  ): Promise<ApiResponse<SchemeEligibilityMatch[]>> {
    await this.delay(220);
    const results: SchemeEligibilityMatch[] = [];
    for (const id of schemeIds) {
      const evalRes = await this.evaluateEligibility(id, demographics);
      if (evalRes.data) {
        results.push(evalRes.data);
      }
    }
    return { success: true, data: results, error: null };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
