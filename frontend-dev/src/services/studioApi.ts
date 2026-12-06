import { API_CONFIG } from '../config/api.config';
import { apiClient } from './apiClient';

export type SubscriberStatus = 'PENDING' | 'ACTIVE' | 'UNSUBSCRIBED';
export type CampaignStatus = 'QUEUED' | 'SENDING' | 'SENT' | 'FAILED';

export interface SubscriberItem {
  id: number;
  email: string;
  status: SubscriberStatus;
  locale: string;
  confirmedAt: string | null;
  unsubscribedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriberCounts {
  total: number;
  active: number;
  pending: number;
  unsubscribed: number;
}

export interface NewsletterCampaign {
  id: number;
  postId: number | null;
  subject: string;
  previewText: string | null;
  status: CampaignStatus;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  sentAt: string | null;
  createdAt: string;
}

export interface DraftPreviewPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  status: string;
  publishedAt: string | null;
  scheduledAt?: string | null;
  createdAt: string;
  updatedAt: string;
  categories?: Array<{ id: number; name: string; slug: string }>;
  tags?: Array<{ id: number; name: string; slug: string }>;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

function getAuthHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {
    'Accept-Language': apiClient.getLanguage(),
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = apiClient.getAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const csrf = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('csrf_token='))
    ?.split('=')[1];
  if (csrf) {
    headers['X-CSRF-Token'] = decodeURIComponent(csrf);
  }
  return headers;
}

async function studioRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<ApiEnvelope<T>> {
  const res = await fetch(`${API_CONFIG.baseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...getAuthHeaders(Boolean(init.body)),
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await res.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }
  if (!res.ok || !payload?.success) {
    throw new Error(payload?.message || `Request failed (${res.status})`);
  }
  return payload;
}

export const studioApi = {
  async subscribe(email: string, locale: string) {
    const res = await studioRequest<{ status: string; message: string }>(
      '/newsletter/subscribe',
      {
        method: 'POST',
        body: JSON.stringify({ email, locale }),
      },
    );
    return res.data;
  },

  async confirmSubscription(token: string) {
    const res = await studioRequest<{ email: string }>(
      `/newsletter/confirm/${encodeURIComponent(token)}`,
    );
    return res.data;
  },

  async unsubscribe(token: string) {
    const res = await studioRequest<{ email: string }>(
      `/newsletter/unsubscribe/${encodeURIComponent(token)}`,
    );
    return res.data;
  },

  async listSubscribers(params: {
    page?: number;
    limit?: number;
    status?: SubscriberStatus;
    search?: string;
  }) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.status) query.set('status', params.status);
    if (params.search?.trim()) query.set('search', params.search.trim());
    const res = await studioRequest<{
      items: SubscriberItem[];
      counts: SubscriberCounts;
    }>(`/newsletter/subscribers?${query.toString()}`);
    return {
      items: res.data.items,
      counts: res.data.counts,
      pagination: res.meta?.pagination ?? {
        page: 1,
        limit: 20,
        total: res.data.items.length,
        totalPages: 1,
      },
    };
  },

  async deleteSubscriber(id: number) {
    await studioRequest<null>(`/newsletter/subscribers/${id}`, {
      method: 'DELETE',
    });
  },

  async exportSubscribersCsv(): Promise<Blob> {
    const res = await fetch(
      `${API_CONFIG.baseUrl}/newsletter/subscribers/export`,
      {
        credentials: 'include',
        headers: getAuthHeaders(false),
      },
    );
    if (!res.ok) {
      throw new Error(`Export failed (${res.status})`);
    }
    return res.blob();
  },

  async listCampaigns() {
    const res = await studioRequest<NewsletterCampaign[]>(
      '/newsletter/campaigns',
    );
    return res.data;
  },

  async sendPostCampaign(input: {
    postId: number;
    subject?: string;
    previewText?: string;
  }) {
    const res = await studioRequest<NewsletterCampaign>(
      '/newsletter/campaigns/send',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
    return res.data;
  },

  async createPreviewToken(postId: string | number) {
    const res = await studioRequest<{
      token: string;
      expiresAt: string;
      previewPath: string;
    }>(`/posts/${postId}/preview-token`, { method: 'POST' });
    return res.data;
  },

  async getPostByPreviewToken(token: string) {
    const res = await studioRequest<DraftPreviewPost>(
      `/posts/preview/${encodeURIComponent(token)}`,
    );
    return res.data;
  },
};
