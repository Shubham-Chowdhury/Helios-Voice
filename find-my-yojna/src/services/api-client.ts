/**
 * Find My Yojna — Shared HTTP Client (api-client.ts)
 * Configurable base URL, typed envelopes, normalized error handling, and request cancellation.
 * Tailored for Python/FastAPI backend architecture.
 */

import type { ApiResponse, ApiError } from '../types/api-response';

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  params?: Record<string, string | number | boolean | undefined | null>;
}

export class FmyApiError extends Error {
  public readonly code: string;
  public readonly status?: number;
  public readonly details?: unknown;
  public readonly timestamp: string;
  public readonly path?: string;

  constructor(error: ApiError) {
    super(error.message);
    this.name = 'FmyApiError';
    this.code = error.code;
    this.status = error.status;
    this.details = error.details;
    this.timestamp = error.timestamp;
    this.path = error.path;
  }
}

export class FmyApiClient {
  private readonly baseUrl: string;
  private readonly defaultTimeoutMs: number;

  constructor(
    baseUrl?: string,
    defaultTimeoutMs: number = 15000
  ) {
    // Configurable via VITE_FMY_API_BASE_URL; fallback to standard local FastAPI port
    const envBaseUrl =
      typeof import.meta !== 'undefined' && import.meta.env
        ? (import.meta.env.VITE_FMY_API_BASE_URL as string | undefined)
        : undefined;

    this.baseUrl = (baseUrl || envBaseUrl || 'http://localhost:8000/api/v1').replace(/\/+$/, '');
    this.defaultTimeoutMs = defaultTimeoutMs;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  /**
   * Internal core fetch execution with timeout, cancellation, and error normalization.
   */
  public async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const { timeoutMs = this.defaultTimeoutMs, params, signal, ...customInit } = options;

    // Build URL with query parameters
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = new URL(`${this.baseUrl}${cleanEndpoint}`);

    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      }
    }

    // Set up timeout controller
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => {
      timeoutController.abort(new Error(`Request timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    // Merge external abort signal if provided
    let effectiveSignal = timeoutController.signal;
    if (signal) {
      const mergedController = new AbortController();
      const onAbort = () => mergedController.abort(signal.reason);
      signal.addEventListener('abort', onAbort, { once: true });
      timeoutController.signal.addEventListener('abort', () => mergedController.abort(timeoutController.signal.reason), { once: true });
      effectiveSignal = mergedController.signal;
    }

    try {
      const response = await fetch(url.toString(), {
        ...customInit,
        signal: effectiveSignal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Client-Platform': 'FindMyYojna-Web',
          ...customInit.headers,
        },
      });

      clearTimeout(timeoutId);

      // Check if response is empty
      if (response.status === 204) {
        return {
          success: true,
          data: null,
          error: null,
        };
      }

      let payload: unknown;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        payload = await response.json();
      } else {
        payload = await response.text();
      }

      if (!response.ok) {
        const errorObj = this.normalizeHttpError(response.status, payload, cleanEndpoint);
        throw new FmyApiError(errorObj);
      }

      // Check if response already conforms to ApiResponse envelope
      if (
        payload &&
        typeof payload === 'object' &&
        'success' in payload &&
        'data' in payload
      ) {
        return payload as ApiResponse<T>;
      }

      // Automatically wrap raw FastAPI responses into ApiResponse envelope
      return {
        success: true,
        data: payload as T,
        error: null,
      };
    } catch (err: unknown) {
      clearTimeout(timeoutId);

      if (err instanceof FmyApiError) {
        throw err;
      }

      // Normalized network or abort errors
      const normalizedError = this.normalizeClientError(err, cleanEndpoint);
      throw new FmyApiError(normalizedError);
    }
  }

  public get<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined | null>,
    options?: Omit<RequestOptions, 'params'>
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'GET', params });
  }

  public post<T>(
    endpoint: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public put<T>(
    endpoint: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public patch<T>(
    endpoint: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public delete<T>(
    endpoint: string,
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  private normalizeHttpError(status: number, body: unknown, path: string): ApiError {
    let message = `API request failed with HTTP ${status}`;
    let code = `HTTP_${status}`;
    let details: unknown = body;

    if (body && typeof body === 'object') {
      const rec = body as Record<string, unknown>;
      if (typeof rec.message === 'string') message = rec.message;
      else if (typeof rec.detail === 'string') message = rec.detail; // FastAPI standard
      if (typeof rec.code === 'string') code = rec.code;
      if (rec.details !== undefined) details = rec.details;
    }

    return {
      code,
      message,
      status,
      details,
      path,
      timestamp: new Date().toISOString(),
    };
  }

  private normalizeClientError(err: unknown, path: string): ApiError {
    const isAbort =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.includes('timed out'));

    if (isAbort) {
      return {
        code: 'REQUEST_TIMEOUT',
        message: 'The request to Find My Yojna server timed out. Please verify your connection.',
        path,
        timestamp: new Date().toISOString(),
      };
    }

    const message =
      err instanceof Error ? err.message : 'A network connection failure occurred.';

    return {
      code: 'NETWORK_UNAVAILABLE',
      message: `${message}. Find My Yojna service may be offline or unreachable.`,
      path,
      timestamp: new Date().toISOString(),
    };
  }
}

export const apiClient = new FmyApiClient();
