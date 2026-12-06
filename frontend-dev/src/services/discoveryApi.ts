/**
 * Phase 2 public reader APIs: server search, archive/series discovery and
 * reactions. Kept separate from apiClient to avoid touching the core client.
 */
import { API_CONFIG } from '../config/api.config';
import { apiClient } from './apiClient';

export interface TextSegment {
  text: string;
  match: boolean;
}

export interface SearchHit {
  id: number;
  slug: string;
  title: string;
  titleSegments: TextSegment[];
  snippet: TextSegment[];
  coverImage: string | null;
  publishedAt: string | null;
  seriesName: string | null;
  category: { name: string; slug: string } | null;
  readingMinutes: number;
  score: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SearchResponse {
  query: string;
  terms: string[];
  items: SearchHit[];
  pagination: Pagination;
}

export interface DiscoveryPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImage: string | null;
  publishedAt: string | null;
  updatedAt: string;
  seriesName: string | null;
  seriesOrder: number | null;
  readingMinutes: number;
  category: { name: string; slug: string } | null;
}

export interface SeriesSummary {
  name: string;
  slug: string;
  postCount: number;
  totalReadingMinutes: number;
  coverImage: string | null;
  description: string | null;
  firstPublishedAt: string | null;
  lastPublishedAt: string | null;
  categories: { name: string; slug: string }[];
}

export interface SeriesDetail extends SeriesSummary {
  posts: DiscoveryPost[];
}

export type ReactionType = 'CLAP' | 'INSIGHTFUL';

export interface ReactionState {
  counts: Record<ReactionType, number>;
  reacted: Record<ReactionType, boolean>;
}

export class DiscoveryApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface Envelope<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: { pagination?: Pagination };
}

async function request<T>(
  path: string,
  init: RequestInit & { signal?: AbortSignal } = {},
): Promise<Envelope<T>> {
  const response = await fetch(`${API_CONFIG.baseUrl}${path}`, {
    ...init,
    headers: {
      'Accept-Language': apiClient.getLanguage(),
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
    credentials: 'same-origin',
  });
  let payload: Envelope<T> | null = null;
  try {
    payload = (await response.json()) as Envelope<T>;
  } catch {
    payload = null;
  }
  if (!response.ok || !payload?.success) {
    throw new DiscoveryApiError(
      payload?.message || `Request failed (${response.status})`,
      response.status,
    );
  }
  return payload;
}

export const discoveryApi = {
  async search(
    q: string,
    options: { page?: number; limit?: number; signal?: AbortSignal } = {},
  ): Promise<SearchResponse> {
    const params = new URLSearchParams({
      q,
      page: String(options.page ?? 1),
      limit: String(options.limit ?? 10),
    });
    const payload = await request<Omit<SearchResponse, 'pagination'>>(
      `/search?${params.toString()}`,
      { signal: options.signal },
    );
    return {
      ...payload.data,
      pagination: payload.meta?.pagination ?? {
        page: 1,
        limit: options.limit ?? 10,
        total: payload.data.items.length,
        totalPages: 1,
      },
    };
  },

  async archive(): Promise<DiscoveryPost[]> {
    return (await request<DiscoveryPost[]>('/discover/archive')).data;
  },

  async seriesList(): Promise<SeriesSummary[]> {
    return (await request<SeriesSummary[]>('/discover/series')).data;
  },

  async series(slug: string): Promise<SeriesDetail> {
    return (
      await request<SeriesDetail>(
        `/discover/series/${encodeURIComponent(slug)}`,
      )
    ).data;
  },

  async reactions(slug: string): Promise<ReactionState> {
    return (
      await request<ReactionState>(`/reactions/${encodeURIComponent(slug)}`, {
        cache: 'no-store',
      })
    ).data;
  },

  async react(slug: string, reaction: ReactionType): Promise<ReactionState> {
    return (
      await request<ReactionState>(`/reactions/${encodeURIComponent(slug)}`, {
        method: 'POST',
        body: JSON.stringify({ reaction }),
      })
    ).data;
  },
};

/** Slug used by the backend for series names (mirrors SlugUtil.generate). */
export function seriesSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Accent-insensitive fold used for client-side filtering (vi friendly). */
export function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}
