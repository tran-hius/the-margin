import { env } from './env.js';

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export const appConfig = {
  apiPrefix: '/api/v1',
  db: {
    poolLimit: 10,
  },
  jwt: {
    accessExpiresIn: '15m',
    refreshExpiresIn: '7d',
    refreshTtlSeconds: REFRESH_TTL_SECONDS,
  },
  cloudinary: {
    folder: 'vibe-blog/posts',
  },
  cookies: {
    refreshTokenName: 'vibe_refresh_token',
    csrfTokenName: 'vibe_csrf_token',
    csrfHeaderName: 'x-csrf-token',
    options: {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: 'strict' as const,
      path: '/',
      maxAge: REFRESH_TTL_SECONDS * 1000,
    },
    csrfCookieOptions: {
      httpOnly: false,
      secure: env.isProduction,
      sameSite: 'strict' as const,
      path: '/',
      maxAge: REFRESH_TTL_SECONDS * 1000,
    },
  },
  cacheTtl: {
    publicPostsListSeconds: 300, // 5 minutes
    postDetailSeconds: 600, // 10 minutes
    categoriesSeconds: 1800, // 30 minutes
    tagsSeconds: 1800, // 30 minutes
    settingsSeconds: 1800, // 30 minutes
  },
  rateLimit: {
    generalWindowMs: 15 * 60 * 1000, // 15 minutes
    generalMaxRequests: 1000,
    authWindowMs: 15 * 60 * 1000, // 15 minutes
    authMaxRequests: 30,
  },
  upload: {
    maxFileSizeBytes: 5 * 1024 * 1024, // 5MB
    allowedMimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ] as const,
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif'] as const,
  },
};
