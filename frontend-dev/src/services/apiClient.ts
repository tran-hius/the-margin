import { API_CONFIG } from '../config/api.config';
import type {
  AnalyticsDashboardData,
  AnalyticsRange,
  AuditLogEntry,
  BlogSettings,
  PostRevision,
} from '../types/blog';

export type BackendCommentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SPAM';

export interface BackendComment {
  id: number;
  postId: number;
  parentId: number | null;
  authorName: string;
  authorEmail?: string;
  authorAvatar: string | null;
  content: string;
  status: BackendCommentStatus;
  isAdminReply: boolean;
  postTitle?: string;
  postSlug?: string;
  createdAt: string;
  updatedAt: string;
  replies?: BackendComment[];
}

export interface BackendCommentStatusCounts {
  total: number;
  PENDING: number;
  APPROVED: number;
  REJECTED: number;
  SPAM: number;
}

export interface BackendRecordViewResult {
  postId: number;
  slug: string;
  viewsCount: number;
  counted: boolean;
}

export interface BackendSiteSettings extends BlogSettings {
  updatedAt?: string;
}

export interface BackendApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    counts?: BackendCommentStatusCounts;
  };
}

export interface BackendApiError {
  success: false;
  code: string;
  message: string;
  errors?: unknown;
}

export interface BackendCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendTag {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackendPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  coverImagePublicId: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  coverCaption?: string | null;
  canonicalUrl?: string | null;
  status: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
  isFeatured?: boolean;
  seriesName?: string | null;
  seriesOrder?: number | null;
  viewsCount?: number;
  wordCount?: number;
  readingTimeMinutes?: number;
  publishedAt: string | null;
  scheduledAt?: string | null;
  createdAt: string;
  updatedAt: string;
  categories?: BackendCategory[];
  tags?: BackendTag[];
}

export interface BackendPostQueryParams {
  page?: number;
  limit?: number;
  status?: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
  search?: string;
  categorySlug?: string;
  categoryId?: number;
  tagSlug?: string;
  tagId?: number;
  sortBy?: 'created_at' | 'published_at' | 'title' | 'views_count';
  sortOrder?: 'ASC' | 'DESC';
}

export interface BackendAdminProfile {
  id: number;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackendLoginResult {
  accessToken: string;
  csrfToken: string;
  admin: BackendAdminProfile;
}

export interface BackendUploadedImage {
  id?: string;
  name?: string;
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  size?: string;
  dimensions?: string;
  mimeType?: string;
  createdAt?: string;
}

export interface BackendMediaAsset {
  id: string;
  publicId: string;
  name: string;
  url: string;
  size: string;
  dimensions: string;
  mimeType: string;
  bytes: number;
  width: number;
  height: number;
  createdAt: string;
}

const AUTH_SESSION_STORAGE_KEY = 'vibe_blog_auth_session_v1';

class ApiClient {
  private accessToken: string | null = null;
  private csrfToken: string | null = null;
  private refreshPromise: Promise<boolean> | null = null;
  private currentLanguage: 'vi' | 'en' = 'vi';

  constructor() {
    this.restoreSession();
    try {
      const savedLang = localStorage.getItem('vibe_blog_language_v1');
      if (savedLang === 'en' || savedLang === 'vi') {
        this.currentLanguage = savedLang;
      }
    } catch {
      this.currentLanguage = 'vi';
    }
  }

  public setLanguage(lang: 'vi' | 'en'): void {
    this.currentLanguage = lang;
  }

  public getLanguage(): 'vi' | 'en' {
    try {
      const savedLang = localStorage.getItem('vibe_blog_language_v1');
      if (savedLang === 'en' || savedLang === 'vi') {
        this.currentLanguage = savedLang;
      }
    } catch {
      // ignore
    }
    return this.currentLanguage;
  }

  private restoreSession(): void {
    try {
      const raw = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          accessToken?: string;
          csrfToken?: string;
        };
        this.accessToken = parsed.accessToken ?? null;
        this.csrfToken = parsed.csrfToken ?? null;
      }
    } catch {
      this.accessToken = null;
      this.csrfToken = null;
    }
  }

  public setAuthTokens(accessToken: string, csrfToken: string): void {
    this.accessToken = accessToken;
    this.csrfToken = csrfToken;
    try {
      sessionStorage.setItem(
        AUTH_SESSION_STORAGE_KEY,
        JSON.stringify({ accessToken, csrfToken }),
      );
    } catch {
      // ignore storage errors
    }
  }

  public clearAuthTokens(): void {
    this.accessToken = null;
    this.csrfToken = null;
    try {
      sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  private buildUrl(
    path: string,
    query?: Record<string, string | number | undefined>,
  ): string {
    const url = `${API_CONFIG.baseUrl}${path}`;
    const params = new URLSearchParams();
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== '') {
          params.append(k, String(v));
        }
      }
    }
    params.set('lang', this.getLanguage());
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  }

  public async tryRefreshToken(): Promise<boolean> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (this.csrfToken) {
          headers['x-csrf-token'] = this.csrfToken;
        }

        const res = await fetch(
          this.buildUrl(API_CONFIG.endpoints.auth.refresh),
          {
            method: 'POST',
            headers,
            credentials: 'include',
          },
        );

        if (!res.ok) {
          this.clearAuthTokens();
          return false;
        }

        const json =
          (await res.json()) as BackendApiSuccess<BackendLoginResult>;
        if (json.success && json.data.accessToken) {
          this.setAuthTokens(json.data.accessToken, json.data.csrfToken);
          return true;
        }
        this.clearAuthTokens();
        return false;
      } catch {
        this.clearAuthTokens();
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  public async request<T>(
    path: string,
    options: RequestInit & {
      query?: Record<string, string | number | undefined>;
      skipAuthRefresh?: boolean;
    } = {},
  ): Promise<BackendApiSuccess<T>> {
    const {
      query,
      skipAuthRefresh,
      headers: customHeaders,
      ...fetchOptions
    } = options;
    const isFormData = fetchOptions.body instanceof FormData;

    const buildHeaders = (): Record<string, string> => {
      const h: Record<string, string> = {
        'Accept-Language': this.getLanguage(),
      };
      if (!isFormData) {
        h['Content-Type'] = 'application/json';
      }
      if (this.accessToken) {
        h['Authorization'] = `Bearer ${this.accessToken}`;
      }
      if (this.csrfToken) {
        h['x-csrf-token'] = this.csrfToken;
      }
      if (customHeaders) {
        Object.assign(h, customHeaders);
      }
      return h;
    };

    const url = this.buildUrl(path, query);
    let response = await fetch(url, {
      ...fetchOptions,
      headers: buildHeaders(),
      credentials: 'include',
      cache: 'no-store',
    });

    if (response.status === 401 && !skipAuthRefresh && this.accessToken) {
      const refreshed = await this.tryRefreshToken();
      if (refreshed) {
        response = await fetch(url, {
          ...fetchOptions,
          headers: buildHeaders(),
          credentials: 'include',
          cache: 'no-store',
        });
      }
    }

    const payload = (await response.json()) as
      | BackendApiSuccess<T>
      | BackendApiError;

    if (!response.ok || !payload.success) {
      const errMessage =
        !payload.success && payload.message
          ? payload.message
          : `Request failed with status ${response.status}`;
      throw new Error(errMessage);
    }

    return payload;
  }

  // --- Auth API ---
  public async login(
    email: string,
    password: string,
  ): Promise<BackendLoginResult> {
    const res = await this.request<BackendLoginResult>(
      API_CONFIG.endpoints.auth.login,
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        skipAuthRefresh: true,
      },
    );
    this.setAuthTokens(res.data.accessToken, res.data.csrfToken);
    return res.data;
  }

  public async logout(): Promise<void> {
    try {
      await this.request<null>(API_CONFIG.endpoints.auth.logout, {
        method: 'POST',
        skipAuthRefresh: true,
      });
    } finally {
      this.clearAuthTokens();
    }
  }

  public async getMe(): Promise<BackendAdminProfile> {
    const res = await this.request<BackendAdminProfile>(
      API_CONFIG.endpoints.auth.me,
      { method: 'GET' },
    );
    return res.data;
  }

  public async updateAdminCredentials(data: {
    currentPassword: string;
    email?: string;
    newPassword?: string;
  }): Promise<BackendAdminProfile> {
    const res = await this.request<BackendAdminProfile>(
      API_CONFIG.endpoints.auth.credentials,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  // --- Categories API ---
  public async getCategories(): Promise<BackendCategory[]> {
    const res = await this.request<BackendCategory[]>(
      API_CONFIG.endpoints.categories.base,
      { method: 'GET' },
    );
    return res.data;
  }

  public async getCategoryById(id: string | number): Promise<BackendCategory> {
    const res = await this.request<BackendCategory>(
      API_CONFIG.endpoints.categories.byId(id),
      { method: 'GET' },
    );
    return res.data;
  }

  public async createCategory(data: {
    name: string;
    slug?: string;
    description?: string;
  }): Promise<BackendCategory> {
    const res = await this.request<BackendCategory>(
      API_CONFIG.endpoints.categories.base,
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  public async updateCategory(
    id: string | number,
    data: { name?: string; slug?: string; description?: string },
  ): Promise<BackendCategory> {
    const res = await this.request<BackendCategory>(
      API_CONFIG.endpoints.categories.byId(id),
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  public async deleteCategory(id: string | number): Promise<void> {
    await this.request<null>(API_CONFIG.endpoints.categories.byId(id), {
      method: 'DELETE',
    });
  }

  // --- Tags API ---
  public async getTags(): Promise<BackendTag[]> {
    const res = await this.request<BackendTag[]>(
      API_CONFIG.endpoints.tags.base,
      {
        method: 'GET',
      },
    );
    return res.data;
  }

  public async createTag(data: {
    name: string;
    slug?: string;
  }): Promise<BackendTag> {
    const res = await this.request<BackendTag>(API_CONFIG.endpoints.tags.base, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data;
  }

  public async updateTag(
    id: string | number,
    data: { name?: string; slug?: string },
  ): Promise<BackendTag> {
    const res = await this.request<BackendTag>(
      API_CONFIG.endpoints.tags.byId(id),
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  public async deleteTag(id: string | number): Promise<void> {
    await this.request<null>(API_CONFIG.endpoints.tags.byId(id), {
      method: 'DELETE',
    });
  }

  // --- Posts API ---
  public async getPublicPosts(
    params?: BackendPostQueryParams,
  ): Promise<BackendPost[]> {
    const res = await this.request<BackendPost[]>(
      API_CONFIG.endpoints.posts.publicList,
      {
        method: 'GET',
        query: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 100,
          search: params?.search,
          categorySlug: params?.categorySlug,
          categoryId: params?.categoryId,
          tagSlug: params?.tagSlug,
          tagId: params?.tagId,
          sortBy: params?.sortBy,
          sortOrder: params?.sortOrder,
        },
      },
    );
    return res.data;
  }

  public async getPublicPostBySlug(slug: string): Promise<BackendPost> {
    const res = await this.request<BackendPost>(
      API_CONFIG.endpoints.posts.publicBySlug(slug),
      { method: 'GET' },
    );
    return res.data;
  }

  public async getAdminPosts(
    params?: BackendPostQueryParams,
  ): Promise<BackendPost[]> {
    const res = await this.request<BackendPost[]>(
      API_CONFIG.endpoints.posts.adminAll,
      {
        method: 'GET',
        query: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 100,
          status: params?.status,
          search: params?.search,
          categorySlug: params?.categorySlug,
          categoryId: params?.categoryId,
          tagSlug: params?.tagSlug,
          tagId: params?.tagId,
          sortBy: params?.sortBy,
          sortOrder: params?.sortOrder,
        },
      },
    );
    return res.data;
  }

  public async getAdminPostById(id: string | number): Promise<BackendPost> {
    const res = await this.request<BackendPost>(
      API_CONFIG.endpoints.posts.byId(id),
      { method: 'GET' },
    );
    return res.data;
  }

  public async createPost(data: {
    title: string;
    slug?: string;
    excerpt?: string | null;
    content: string;
    coverImage?: string | null;
    metaTitle?: string | null;
    metaDescription?: string | null;
    coverCaption?: string | null;
    canonicalUrl?: string | null;
    status: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
    scheduledAt?: string | null;
    isFeatured?: boolean;
    seriesName?: string | null;
    seriesOrder?: number | null;
    categoryIds: number[];
    tagIds: number[];
  }): Promise<BackendPost> {
    const res = await this.request<BackendPost>(
      API_CONFIG.endpoints.posts.publicList,
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  public async updatePost(
    id: string | number,
    data: {
      title?: string;
      slug?: string;
      excerpt?: string | null;
      content?: string;
      coverImage?: string | null;
      metaTitle?: string | null;
      metaDescription?: string | null;
      coverCaption?: string | null;
      canonicalUrl?: string | null;
      status?: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
      scheduledAt?: string | null;
      isFeatured?: boolean;
      seriesName?: string | null;
      seriesOrder?: number | null;
      categoryIds?: number[];
      tagIds?: number[];
    },
  ): Promise<BackendPost> {
    const res = await this.request<BackendPost>(
      API_CONFIG.endpoints.posts.byId(id),
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  public async recordPostView(
    slug: string,
    referrer?: string,
  ): Promise<BackendRecordViewResult> {
    const res = await this.request<BackendRecordViewResult>(
      API_CONFIG.endpoints.posts.recordView(slug),
      {
        method: 'POST',
        body: JSON.stringify(referrer ? { referrer } : {}),
        skipAuthRefresh: true,
      },
    );
    return res.data;
  }

  // --- Comments API ---
  public async getPostComments(
    postId: string | number,
  ): Promise<BackendComment[]> {
    const res = await this.request<BackendComment[]>(
      API_CONFIG.endpoints.posts.comments(postId),
      { method: 'GET', skipAuthRefresh: true },
    );
    return res.data;
  }

  public async submitPostComment(
    postId: string | number,
    data: {
      parentId?: number | null;
      authorName: string;
      authorEmail: string;
      content: string;
      website?: string;
    },
  ): Promise<BackendComment> {
    const res = await this.request<BackendComment>(
      API_CONFIG.endpoints.posts.comments(postId),
      {
        method: 'POST',
        body: JSON.stringify(data),
        skipAuthRefresh: true,
      },
    );
    return res.data;
  }

  public async getAdminComments(params?: {
    page?: number;
    limit?: number;
    status?: BackendCommentStatus;
    postId?: number;
    search?: string;
  }): Promise<{
    items: BackendComment[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    counts?: BackendCommentStatusCounts;
  }> {
    const res = await this.request<BackendComment[]>(
      API_CONFIG.endpoints.comments.base,
      {
        method: 'GET',
        query: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 50,
          status: params?.status,
          postId: params?.postId,
          search: params?.search,
        },
      },
    );
    return {
      items: res.data,
      pagination: res.meta?.pagination,
      counts: res.meta?.counts,
    };
  }

  public async updateCommentStatus(
    id: string | number,
    status: BackendCommentStatus,
  ): Promise<BackendComment> {
    const res = await this.request<BackendComment>(
      API_CONFIG.endpoints.comments.status(id),
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    );
    return res.data;
  }

  public async replyToComment(
    id: string | number,
    data: { content: string; authorName?: string; authorAvatar?: string | null },
  ): Promise<BackendComment> {
    const res = await this.request<BackendComment>(
      API_CONFIG.endpoints.comments.reply(id),
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  public async bulkModerateComments(
    ids: number[],
    action: 'APPROVE' | 'REJECT' | 'SPAM' | 'DELETE',
  ): Promise<{ affected: number }> {
    const res = await this.request<{ affected: number }>(
      API_CONFIG.endpoints.comments.bulk,
      {
        method: 'POST',
        body: JSON.stringify({ ids, action }),
      },
    );
    return res.data;
  }

  public async deleteComment(id: string | number): Promise<void> {
    await this.request<null>(API_CONFIG.endpoints.comments.byId(id), {
      method: 'DELETE',
    });
  }

  // --- Admin Analytics & Audit Logs API ---
  public async getAnalytics(
    range: AnalyticsRange = '7d',
  ): Promise<AnalyticsDashboardData> {
    const res = await this.request<AnalyticsDashboardData>(
      API_CONFIG.endpoints.admin.analytics,
      {
        method: 'GET',
        query: { range },
      },
    );
    return res.data;
  }

  public async getAuditLogs(params?: {
    page?: number;
    limit?: number;
    action?: string;
    entityType?: string;
  }): Promise<{
    items: AuditLogEntry[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }> {
    const res = await this.request<AuditLogEntry[]>(
      API_CONFIG.endpoints.admin.auditLogs,
      {
        method: 'GET',
        query: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 20,
          action: params?.action,
          entityType: params?.entityType,
        },
      },
    );
    return {
      items: res.data,
      pagination: res.meta?.pagination,
    };
  }

  public async publishPost(id: string | number): Promise<BackendPost> {
    const res = await this.request<BackendPost>(
      API_CONFIG.endpoints.posts.publish(id),
      { method: 'PATCH' },
    );
    return res.data;
  }

  public async unpublishPost(id: string | number): Promise<BackendPost> {
    const res = await this.request<BackendPost>(
      API_CONFIG.endpoints.posts.unpublish(id),
      { method: 'PATCH' },
    );
    return res.data;
  }

  public async deletePost(id: string | number): Promise<void> {
    await this.request<null>(API_CONFIG.endpoints.posts.byId(id), {
      method: 'DELETE',
    });
  }

  // --- Post Revisions API ---
  public async getPostRevisions(
    postId: string | number,
  ): Promise<PostRevision[]> {
    const res = await this.request<PostRevision[]>(
      API_CONFIG.endpoints.posts.revisions(postId),
      { method: 'GET' },
    );
    return res.data;
  }

  public async createPostRevision(
    postId: string | number,
    data: { title: string; excerpt?: string | null; content: string },
  ): Promise<PostRevision> {
    const res = await this.request<PostRevision>(
      API_CONFIG.endpoints.posts.revisions(postId),
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  // --- Uploads & Media Vault API ---
  public async getMediaAssets(): Promise<BackendMediaAsset[]> {
    const res = await this.request<BackendMediaAsset[]>(
      API_CONFIG.endpoints.uploads.base,
      { method: 'GET' },
    );
    return res.data;
  }

  public async createMediaAsset(data: {
    name: string;
    url: string;
    publicId?: string;
    size?: string;
    dimensions?: string;
    mimeType?: string;
  }): Promise<BackendMediaAsset> {
    const res = await this.request<BackendMediaAsset>(
      API_CONFIG.endpoints.uploads.base,
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  public async uploadImage(
    file: File,
    customName?: string,
  ): Promise<BackendUploadedImage> {
    const formData = new FormData();
    formData.append('image', file);
    if (customName) {
      formData.append('name', customName);
    }

    const res = await this.request<BackendUploadedImage>(
      API_CONFIG.endpoints.uploads.image,
      {
        method: 'POST',
        body: formData,
      },
    );
    return res.data;
  }

  public async deleteUploadedImage(publicId: string): Promise<void> {
    await this.request<{ publicId: string }>(
      API_CONFIG.endpoints.uploads.image,
      {
        method: 'DELETE',
        body: JSON.stringify({ publicId }),
      },
    );
  }

  // --- Site Settings & About API ---
  public async getSettings(): Promise<BackendSiteSettings> {
    const res = await this.request<BackendSiteSettings>(
      API_CONFIG.endpoints.settings.base,
      { method: 'GET' },
    );
    return res.data;
  }

  public async updateSettings(
    data: Partial<BlogSettings>,
  ): Promise<BackendSiteSettings> {
    const res = await this.request<BackendSiteSettings>(
      API_CONFIG.endpoints.settings.base,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  }

  public async resetSettings(): Promise<BackendSiteSettings> {
    const res = await this.request<BackendSiteSettings>(
      API_CONFIG.endpoints.settings.reset,
      {
        method: 'POST',
      },
    );
    return res.data;
  }
}

export const apiClient = new ApiClient();
