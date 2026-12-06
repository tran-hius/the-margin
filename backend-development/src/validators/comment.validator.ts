import { z } from 'zod';

export const commentIdParamSchema = z.object({
  params: z.object({
    id: z.coerce
      .number()
      .int()
      .positive('Comment ID must be a positive integer'),
  }),
});

export const postCommentsParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive('Post ID must be a positive integer'),
  }),
});

export const createCommentSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive('Post ID must be a positive integer'),
  }),
  body: z.object({
    parentId: z.coerce.number().int().positive().nullable().optional(),
    authorName: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(120),
    authorEmail: z
      .string()
      .trim()
      .email('Please provide a valid email address')
      .max(255),
    authorAvatar: z.string().url().max(500).nullable().optional(),
    content: z
      .string()
      .trim()
      .min(2, 'Comment must be at least 2 characters')
      .max(5000, 'Comment cannot exceed 5000 characters'),
    website: z.string().max(255).optional(), // Honeypot field
  }),
});

export const adminCommentQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SPAM']).optional(),
    postId: z.coerce.number().int().positive().optional(),
    search: z.string().trim().optional(),
    lang: z.string().trim().optional(),
  }),
});

export const updateCommentStatusSchema = z.object({
  params: z.object({
    id: z.coerce
      .number()
      .int()
      .positive('Comment ID must be a positive integer'),
  }),
  body: z.object({
    status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SPAM']),
  }),
});

export const adminReplyCommentSchema = z.object({
  params: z.object({
    id: z.coerce
      .number()
      .int()
      .positive('Comment ID must be a positive integer'),
  }),
  body: z.object({
    content: z
      .string()
      .trim()
      .min(1, 'Reply content is required')
      .max(5000, 'Reply cannot exceed 5000 characters'),
    authorName: z.string().trim().min(1).max(120).optional(),
    authorAvatar: z.string().url().max(500).nullable().optional(),
  }),
});

export const bulkModerateCommentsSchema = z.object({
  body: z.object({
    ids: z
      .array(z.coerce.number().int().positive())
      .min(1, 'At least one comment ID is required')
      .max(100),
    action: z.enum(['APPROVE', 'REJECT', 'SPAM', 'DELETE']),
  }),
});
