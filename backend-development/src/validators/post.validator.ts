import { z } from 'zod';

const idArrayPreprocessor = (val: unknown): unknown => {
  if (val === undefined || val === null || val === '') {
    return undefined;
  }
  if (Array.isArray(val)) {
    return val.map((item) => Number(item));
  }
  if (typeof val === 'string') {
    try {
      const parsed: unknown = JSON.parse(val);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => Number(item));
      }
    } catch {
      return val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map(Number);
    }
  }
  return val;
};

const emptyToNull = (val: unknown): unknown => {
  if (typeof val === 'string' && val.trim() === '') {
    return null;
  }
  return val;
};

const optionalUrlSchema = z.preprocess(
  emptyToNull,
  z.string().trim().url('Invalid canonical URL').max(500).nullable().optional(),
);

export const postIdParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive('Post ID must be a positive integer'),
  }),
});

export const postSlugParamSchema = z.object({
  params: z.object({
    slug: z.string().trim().min(1, 'Post slug is required'),
  }),
});

export const previewTokenParamSchema = z.object({
  params: z.object({
    token: z.string().trim().min(16).max(128),
  }),
});

export const postQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).optional(),
    search: z.string().trim().optional(),
    categorySlug: z.string().trim().optional(),
    categoryId: z.coerce.number().int().positive().optional(),
    tagSlug: z.string().trim().optional(),
    tagId: z.coerce.number().int().positive().optional(),
    sortBy: z
      .enum(['created_at', 'published_at', 'title', 'views_count'])
      .optional(),
    sortOrder: z.enum(['ASC', 'DESC']).optional(),
    lang: z.string().trim().optional(),
  }),
});

export const createPostSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, 'Title is required').max(255),
    slug: z.string().trim().min(1).max(255).optional(),
    excerpt: z.string().trim().max(1000).nullable().optional(),
    content: z.string().min(1, 'Content is required'),
    coverImage: z.string().url('Invalid cover image URL').nullable().optional(),
    coverImagePublicId: z.string().trim().max(255).nullable().optional(),
    metaTitle: z.string().trim().max(255).nullable().optional(),
    metaDescription: z.string().trim().max(500).nullable().optional(),
    coverCaption: z.string().trim().max(500).nullable().optional(),
    canonicalUrl: optionalUrlSchema,
    status: z
      .enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'])
      .default('DRAFT'),
    scheduledAt: z.string().datetime().nullable().optional(),
    isFeatured: z.coerce.boolean().optional().default(false),
    seriesName: z.string().trim().max(255).nullable().optional(),
    seriesOrder: z.coerce.number().int().positive().nullable().optional(),
    categoryIds: z
      .preprocess(
        idArrayPreprocessor,
        z.array(z.number().int().positive()).default([]),
      )
      .default([]),
    tagIds: z
      .preprocess(
        idArrayPreprocessor,
        z.array(z.number().int().positive()).default([]),
      )
      .default([]),
  }),
});

export const updatePostSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive('Post ID must be a positive integer'),
  }),
  body: z.object({
    title: z.string().trim().min(1).max(255).optional(),
    slug: z.string().trim().min(1).max(255).optional(),
    excerpt: z.string().trim().max(1000).nullable().optional(),
    content: z.string().min(1).optional(),
    coverImage: z.string().url('Invalid cover image URL').nullable().optional(),
    coverImagePublicId: z.string().trim().max(255).nullable().optional(),
    metaTitle: z.string().trim().max(255).nullable().optional(),
    metaDescription: z.string().trim().max(500).nullable().optional(),
    coverCaption: z.string().trim().max(500).nullable().optional(),
    canonicalUrl: optionalUrlSchema,
    status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).optional(),
    scheduledAt: z.string().datetime().nullable().optional(),
    isFeatured: z.boolean().optional(),
    seriesName: z.string().trim().max(255).nullable().optional(),
    seriesOrder: z.number().int().positive().nullable().optional(),
    categoryIds: z.preprocess(
      idArrayPreprocessor,
      z.array(z.number().int().positive()).optional(),
    ),
    tagIds: z.preprocess(
      idArrayPreprocessor,
      z.array(z.number().int().positive()).optional(),
    ),
  }),
});

export const createPostRevisionSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive('Post ID must be a positive integer'),
  }),
  body: z.object({
    title: z.string().trim().min(1, 'Title is required').max(255),
    excerpt: z.string().trim().max(1000).nullable().optional(),
    content: z.string().min(1, 'Content is required'),
  }),
});
