import { z } from 'zod';

export const deleteUploadedImageSchema = z.object({
  body: z.object({
    publicId: z.string().trim().min(1, 'Cloudinary publicId is required'),
  }),
});
