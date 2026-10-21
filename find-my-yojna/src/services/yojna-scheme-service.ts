/**
 * Find My Yojna — Government Scheme Service (yojna-scheme-service.ts)
 * Feature: "Discover" (Government scheme discovery)
 *
 * Implements IYojnaSchemeService contract with distinct HTTP production service
 * and offline/development mock adapter.
 */

import type { YojnaScheme } from '../types/yojna-scheme';
import type { ApiResponse, PaginatedResponse } from '../types/api-response';
import type { SchemeCategory, SchemeId } from '../types/common';
import { apiClient, FmyApiClient } from './api-client';
import { MOCK_SCHEMES } from '../data/mock-schemes';

export interface SchemeFilterOptions {
  category?: SchemeCategory;
  state?: string;
  jurisdiction?: 'central' | 'state' | 'joint';
  searchQuery?: string;
  page?: number;
  pageSize?: number;
}

export interface IYojnaSchemeService {
  listSchemes(filters?: SchemeFilterOptions): Promise<ApiResponse<PaginatedResponse<YojnaScheme>>>;
  getSchemeById(id: SchemeId): Promise<ApiResponse<YojnaScheme>>;
  getSchemeBySlug(slug: string): Promise<ApiResponse<YojnaScheme>>;
  searchSchemes(query: string): Promise<ApiResponse<YojnaScheme[]>>;
}

/**
 * Production implementation communicating with FastAPI /schemes endpoints
 */
export class HttpYojnaSchemeService implements IYojnaSchemeService {
  constructor(private readonly client: FmyApiClient = apiClient) {}

  public async listSchemes(
    filters: SchemeFilterOptions = {}
  ): Promise<ApiResponse<PaginatedResponse<YojnaScheme>>> {
    return this.client.get<PaginatedResponse<YojnaScheme>>('/schemes', {
      category: filters.category,
      state: filters.state,
      jurisdiction: filters.jurisdiction,
      q: filters.searchQuery,
      page: filters.page,
      page_size: filters.pageSize,
    });
  }

  public async getSchemeById(id: SchemeId): Promise<ApiResponse<YojnaScheme>> {
    return this.client.get<YojnaScheme>(`/schemes/${id}`);
  }

  public async getSchemeBySlug(slug: string): Promise<ApiResponse<YojnaScheme>> {
    return this.client.get<YojnaScheme>(`/schemes/slug/${slug}`);
  }

  public async searchSchemes(query: string): Promise<ApiResponse<YojnaScheme[]>> {
    return this.client.get<YojnaScheme[]>('/schemes/search', { q: query });
  }
}

/**
 * Mock adapter for offline development and local Codex component testing
 */
export class MockYojnaSchemeService implements IYojnaSchemeService {
  private schemes: YojnaScheme[];

  constructor(initialData: YojnaScheme[] = MOCK_SCHEMES) {
    this.schemes = [...initialData];
  }

  public async listSchemes(
    filters: SchemeFilterOptions = {}
  ): Promise<ApiResponse<PaginatedResponse<YojnaScheme>>> {
    await this.delay(100);
    let filtered = [...this.schemes];

    if (filters.category) {
      filtered = filtered.filter((s) => s.category === filters.category);
    }
    if (filters.jurisdiction) {
      filtered = filtered.filter((s) => s.jurisdiction === filters.jurisdiction);
    }
    if (filters.state && filters.state !== 'All India') {
      filtered = filtered.filter(
        (s) => s.state === filters.state || s.state === 'All India'
      );
    }
    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q) ||
          s.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    const page = filters.page || 1;
    const pageSize = filters.pageSize || 10;
    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);

    return {
      success: true,
      data: {
        items,
        total,
        page,
        pageSize,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
      error: null,
    };
  }

  public async getSchemeById(id: SchemeId): Promise<ApiResponse<YojnaScheme>> {
    await this.delay(80);
    const scheme = this.schemes.find((s) => s.id === id);
    if (!scheme) {
      return {
        success: false,
        data: null,
        error: {
          code: 'SCHEME_NOT_FOUND',
          message: `Scheme with ID '${id}' was not found.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    return { success: true, data: { ...scheme }, error: null };
  }

  public async getSchemeBySlug(slug: string): Promise<ApiResponse<YojnaScheme>> {
    await this.delay(80);
    const scheme = this.schemes.find((s) => s.slug === slug);
    if (!scheme) {
      return {
        success: false,
        data: null,
        error: {
          code: 'SCHEME_NOT_FOUND',
          message: `Scheme with slug '${slug}' was not found.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    return { success: true, data: { ...scheme }, error: null };
  }

  public async searchSchemes(query: string): Promise<ApiResponse<YojnaScheme[]>> {
    await this.delay(100);
    const q = query.toLowerCase().trim();
    const results = this.schemes.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q))
    );
    return { success: true, data: results, error: null };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
