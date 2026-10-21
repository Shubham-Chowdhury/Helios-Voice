/**
 * Find My Yojna — TrustScan Verification Service (trust-scan-service.ts)
 * Feature: "TrustScan" (Scheme and link verification)
 *
 * Implements ITrustScanService contract with distinct HTTP production service
 * and offline/development mock adapter.
 */

import type { SchemeVerificationReport } from '../types/scheme-verification-report';
import type { ApiResponse } from '../types/api-response';
import type { ReportId } from '../types/common';
import { apiClient, FmyApiClient } from './api-client';
import { MOCK_TRUST_SCAN_REPORTS } from '../data/mock-trust-scan';

export interface ITrustScanService {
  verifyTarget(queryOrUrl: string): Promise<ApiResponse<SchemeVerificationReport>>;
  getReport(reportId: ReportId): Promise<ApiResponse<SchemeVerificationReport>>;
  listRecentReports(): Promise<ApiResponse<SchemeVerificationReport[]>>;
}

/**
 * Production implementation communicating with FastAPI /trust-scan endpoints
 */
export class HttpTrustScanService implements ITrustScanService {
  constructor(private readonly client: FmyApiClient = apiClient) {}

  public async verifyTarget(queryOrUrl: string): Promise<ApiResponse<SchemeVerificationReport>> {
    return this.client.post<SchemeVerificationReport>('/trust-scan/verify', {
      target: queryOrUrl,
    });
  }

  public async getReport(reportId: ReportId): Promise<ApiResponse<SchemeVerificationReport>> {
    return this.client.get<SchemeVerificationReport>(`/trust-scan/reports/${reportId}`);
  }

  public async listRecentReports(): Promise<ApiResponse<SchemeVerificationReport[]>> {
    return this.client.get<SchemeVerificationReport[]>('/trust-scan/recent');
  }
}

/**
 * Mock adapter for offline testing and verification demonstration
 */
export class MockTrustScanService implements ITrustScanService {
  private reports: SchemeVerificationReport[];

  constructor(initialData: SchemeVerificationReport[] = MOCK_TRUST_SCAN_REPORTS) {
    this.reports = [...initialData];
  }

  public async verifyTarget(queryOrUrl: string): Promise<ApiResponse<SchemeVerificationReport>> {
    await this.delay(250);
    const lower = queryOrUrl.toLowerCase();
    const match = this.reports.find(
      (r) =>
        r.targetQueryOrUrl.toLowerCase().includes(lower) ||
        lower.includes(r.targetQueryOrUrl.toLowerCase())
    );

    if (match) {
      return { success: true, data: { ...match }, error: null };
    }

    // Default neutral 'unable_to_verify' report for uncataloged inputs (not fraudulent)
    const fallbackReport: SchemeVerificationReport = {
      id: `report-ts-${Date.now()}`,
      targetQueryOrUrl: queryOrUrl,
      overallState: 'unable_to_verify',
      safetyScore: 50,
      executiveSummary:
        'This query or link is not currently indexed in the Find My Yojna verified database. Missing information does not mean fraud, but exercise caution before sharing credentials.',
      evidence: [],
      confirmedClaims: [],
      conflicts: [],
      unknowns: ['Target entity has not been registered with national gazette archives.'],
      officialSources: ['https://india.gov.in'],
      safeNextSteps: [
        {
          stepNumber: 1,
          guidanceText: 'Always verify scheme announcements directly on national portal india.gov.in.',
        },
      ],
      verifiedAt: new Date().toISOString(),
      analyzerVersion: '1.9.4-mock',
      isSyntheticReport: true,
    };

    return { success: true, data: fallbackReport, error: null };
  }

  public async getReport(reportId: ReportId): Promise<ApiResponse<SchemeVerificationReport>> {
    await this.delay(80);
    const report = this.reports.find((r) => r.id === reportId);
    if (!report) {
      return {
        success: false,
        data: null,
        error: {
          code: 'REPORT_NOT_FOUND',
          message: `Verification report with ID '${reportId}' not found.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    return { success: true, data: { ...report }, error: null };
  }

  public async listRecentReports(): Promise<ApiResponse<SchemeVerificationReport[]>> {
    await this.delay(100);
    return { success: true, data: [...this.reports], error: null };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
