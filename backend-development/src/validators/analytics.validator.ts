import { z } from 'zod';

export const recordPostViewSchema = z.object({
  params: z.object({
    slug: z.string().trim().min(1, 'Post slug is required'),
  }),
  body: z
    .object({
      referrer: z.string().trim().max(1000).optional(),
    })
    .optional(),
});

export const analyticsQuerySchema = z.object({
  query: z.object({
    range: z.enum(['7d', '30d', '90d']).default('7d'),
    lang: z.string().trim().optional(),
  }),
});

export const auditLogsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    action: z.string().trim().max(100).optional(),
    entityType: z.string().trim().max(60).optional(),
    lang: z.string().trim().optional(),
  }),
});
