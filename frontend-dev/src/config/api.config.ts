/**
 * Centralized API Configuration for Frontend
 * Avoids hardcoding API URLs across components.
 */
const rawBaseUrl =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  '/api/v1';

export const API_CONFIG = {
  baseUrl: rawBaseUrl.replace(/\/+$/, ''),
  endpoints: {
    auth: {
      login: '/auth/login',
      refresh: '/auth/refresh',
      logout: '/auth/logout',
      me: '/auth/me',
      credentials: '/auth/credentials',
    },
    posts: {
      publicList: '/posts',
      publicBySlug: (slug: string) => `/posts/slug/${encodeURIComponent(slug)}`,
      adminAll: '/posts/admin/all',
      byId: (id: string | number) => `/posts/${id}`,
      publish: (id: string | number) => `/posts/${id}/publish`,
      unpublish: (id: string | number) => `/posts/${id}/unpublish`,
      revisions: (id: string | number) => `/posts/${id}/revisions`,
      recordView: (slug: string) => `/posts/${encodeURIComponent(slug)}/view`,
      comments: (id: string | number) => `/posts/${id}/comments`,
    },
    comments: {
      base: '/comments',
      bulk: '/comments/bulk',
      byId: (id: string | number) => `/comments/${id}`,
      status: (id: string | number) => `/comments/${id}/status`,
      reply: (id: string | number) => `/comments/${id}/reply`,
    },
    admin: {
      analytics: '/admin/analytics',
      auditLogs: '/admin/audit-logs',
    },
    categories: {
      base: '/categories',
      byId: (id: string | number) => `/categories/${id}`,
    },
    tags: {
      base: '/tags',
      byId: (id: string | number) => `/tags/${id}`,
    },
    uploads: {
      base: '/uploads',
      image: '/uploads/image',
    },
    settings: {
      base: '/settings',
      reset: '/settings/reset',
    },
  },
} as const;
