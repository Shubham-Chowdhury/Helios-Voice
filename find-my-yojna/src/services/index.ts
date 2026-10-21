/**
 * Find My Yojna — Services Index (index.ts)
 * Unified export point for API client, service interfaces, HTTP implementations, and mock adapters.
 */

export * from './api-client';
export * from './profile-service';
export * from './yojna-scheme-service';
export * from './eligibility-service';
export * from './document-service';
export * from './trust-scan-service';
export * from './pulse-service';
export * from './signals-service';
export * from './track-service';

// Service Factory / Default Instances
import { HttpProfileService, MockProfileService, type IProfileService } from './profile-service';
import {
  HttpYojnaSchemeService,
  MockYojnaSchemeService,
  type IYojnaSchemeService,
} from './yojna-scheme-service';
import {
  HttpEligibilityService,
  MockEligibilityService,
  type IEligibilityService,
} from './eligibility-service';
import {
  HttpDocumentService,
  MockDocumentService,
  type IDocumentService,
} from './document-service';
import {
  HttpTrustScanService,
  MockTrustScanService,
  type ITrustScanService,
} from './trust-scan-service';
import { HttpPulseService, MockPulseService, type IPulseService } from './pulse-service';
import {
  HttpSignalsService,
  MockSignalsService,
  type ISignalsService,
} from './signals-service';
import { HttpTrackService, MockTrackService, type ITrackService } from './track-service';

/**
 * Automatically determine whether to use Mock adapters or live FastAPI backend
 * Enabled if VITE_FMY_USE_MOCK is 'true' or in development when backend is not configured.
 */
const shouldUseMock = (): boolean => {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    if (import.meta.env.VITE_FMY_USE_MOCK === 'false') return false;
    if (import.meta.env.VITE_FMY_USE_MOCK === 'true') return true;
  }
  // Default to mock in development if backend url is unset or offline
  return true;
};

export const isMockMode = shouldUseMock();

export const profileService: IProfileService = isMockMode
  ? new MockProfileService()
  : new HttpProfileService();

export const yojnaSchemeService: IYojnaSchemeService = isMockMode
  ? new MockYojnaSchemeService()
  : new HttpYojnaSchemeService();

export const eligibilityService: IEligibilityService = isMockMode
  ? new MockEligibilityService()
  : new HttpEligibilityService();

export const documentService: IDocumentService = isMockMode
  ? new MockDocumentService()
  : new HttpDocumentService();

export const trustScanService: ITrustScanService = isMockMode
  ? new MockTrustScanService()
  : new HttpTrustScanService();

export const pulseService: IPulseService = isMockMode
  ? new MockPulseService()
  : new HttpPulseService();

export const signalsService: ISignalsService = isMockMode
  ? new MockSignalsService()
  : new HttpSignalsService();

export const trackService: ITrackService = isMockMode
  ? new MockTrackService()
  : new HttpTrackService();
