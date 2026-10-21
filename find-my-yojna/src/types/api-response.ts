/**
 * Find My Yojna — API Response Contracts (api-response.ts)
 * Standard envelope, pagination wrapper, and error schema.
 * Designed for compatibility with FastAPI Python backend.
 */

export interface ApiResponseMetadata {
  requestId: string;
  timestamp: string;
  processingTimeMs?: number;
  apiVersion: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
  timestamp: string;
  path?: string;
  status?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: ApiError | null;
  meta?: ApiResponseMetadata;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}
