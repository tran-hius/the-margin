import { z } from 'zod';

export const createMediaUrlSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Asset name is required').max(255),
    url: z.string().trim().url('Valid image URL is required').max(1000),
    size: z.string().trim().max(64).optional(),
    dimensions: z.string().trim().max(64).optional(),
    mimeType: z.string().trim().max(100).optional(),
  }),
});

export const deleteUploadedImageSchema = z.object({
  body: z.object({
    publicId: z.string().trim().min(1, 'Asset publicId is required'),
  }),
});
