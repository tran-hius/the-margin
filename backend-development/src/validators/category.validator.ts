import { z } from 'zod';

export const categoryIdParamSchema = z.object({
  params: z.object({
    id: z.coerce
      .number()
      .int()
      .positive('Category ID must be a positive integer'),
  }),
});

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Category name is required').max(120),
    slug: z.string().trim().min(1).max(140).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.coerce
      .number()
      .int()
      .positive('Category ID must be a positive integer'),
  }),
  body: z
    .object({
      name: z.string().trim().min(1).max(120).optional(),
      slug: z.string().trim().min(1).max(140).optional(),
      description: z.string().trim().max(2000).nullable().optional(),
    })
    .refine(
      (data) =>
        data.name !== undefined ||
        data.slug !== undefined ||
        data.description !== undefined,
      { message: 'At least one field must be provided for update' },
    ),
});
