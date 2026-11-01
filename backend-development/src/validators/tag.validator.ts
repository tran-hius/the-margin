import { z } from 'zod';

export const tagIdParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive('Tag ID must be a positive integer'),
  }),
});

export const createTagSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Tag name is required').max(100),
    slug: z.string().trim().min(1).max(120).optional(),
  }),
});

export const updateTagSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive('Tag ID must be a positive integer'),
  }),
  body: z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      slug: z.string().trim().min(1).max(120).optional(),
    })
    .refine((data) => data.name !== undefined || data.slug !== undefined, {
      message: 'At least one field must be provided for update',
    }),
});
