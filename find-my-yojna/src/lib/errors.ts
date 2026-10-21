/**
 * Find My Yojna — Error Definitions & Helpers (errors.ts)
 * Unified domain errors, type guards, and human-readable message formatters.
 */

import type { ApiError } from '../types/api-response';
import { FmyApiError } from '../services/api-client';

export class AppError extends Error {
  public readonly code: string;
  public readonly timestamp: string;

  constructor(message: string, code: string = 'APP_ERROR') {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.timestamp = new Date().toISOString();
  }
}

export class ValidationError extends AppError {
  public readonly field?: string;

  constructor(message: string, field?: string) {
    super(message, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
    this.field = field;
  }
}

export class NetworkError extends AppError {
  public readonly isTimeout: boolean;

  constructor(message: string, isTimeout: boolean = false) {
    super(message, isTimeout ? 'TIMEOUT_ERROR' : 'NETWORK_ERROR');
    this.name = 'NetworkError';
    this.isTimeout = isTimeout;
  }
}

export class SecurityWarningError extends AppError {
  public readonly severity: 'warning' | 'critical';

  constructor(message: string, severity: 'warning' | 'critical' = 'warning') {
    super(message, 'SECURITY_WARNING');
    this.name = 'SecurityWarningError';
    this.severity = severity;
  }
}

/**
 * Type guard for FmyApiError
 */
export function isFmyApiError(error: unknown): error is FmyApiError {
  return error instanceof FmyApiError;
}

/**
 * Type guard for general ApiError object
 */
export function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    'timestamp' in error
  );
}

/**
 * Formats any thrown exception or rejection into a safe, citizen-friendly message.
 */
export function getUserFriendlyErrorMessage(error: unknown): string {
  if (!error) return 'An unexpected error occurred. Please try again.';

  if (isFmyApiError(error)) {
    if (error.code === 'NETWORK_UNAVAILABLE') {
      return 'Unable to reach Find My Yojna servers. Please check your internet connection.';
    }
    if (error.code === 'REQUEST_TIMEOUT') {
      return 'The request timed out. Please check your network and try again.';
    }
    if (error.status === 404) {
      return 'The requested scheme, document, or record was not found.';
    }
    if (error.status === 403) {
      return 'You do not have permission to access this resource.';
    }
    return error.message;
  }

  if (error instanceof ValidationError) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'An error occurred while processing your request.';
}
