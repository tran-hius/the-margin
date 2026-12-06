import { QueryClient } from '@tanstack/react-query';
import type { AnalyticsRange } from '../types/blog';
import type {
  BackendCommentStatus,
  BackendPostQueryParams,
} from '../services/apiClient';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      gcTime: 10 * 60 * 1000, // 10 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  posts: {
    all: ['posts'] as const,
    list: (
      scope: 'public' | 'admin',
      lang: string,
      params?: BackendPostQueryParams,
    ) => ['posts', scope, lang, params ?? {}] as const,
    bySlug: (slug: string, lang: string) =>
      ['posts', 'slug', slug, lang] as const,
    byId: (id: string, lang: string) => ['posts', 'id', id, lang] as const,
  },
  comments: {
    all: ['comments'] as const,
    byPost: (postId: string | number) =>
      ['comments', 'post', String(postId)] as const,
    adminList: (params?: {
      page?: number;
      limit?: number;
      status?: BackendCommentStatus;
      postId?: number;
      search?: string;
    }) => ['comments', 'admin', params ?? {}] as const,
  },
  analytics: {
    all: ['analytics'] as const,
    dashboard: (range: AnalyticsRange) =>
      ['analytics', 'dashboard', range] as const,
    auditLogs: (params?: {
      page?: number;
      limit?: number;
      action?: string;
      entityType?: string;
    }) => ['analytics', 'audit-logs', params ?? {}] as const,
  },
  categories: {
    all: (lang: string) => ['categories', lang] as const,
  },
  tags: {
    all: (lang: string) => ['tags', lang] as const,
  },
  media: {
    all: ['media'] as const,
  },
  settings: {
    all: (lang: string) => ['settings', lang] as const,
  },
} as const;
