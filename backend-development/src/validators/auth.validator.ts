import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
    totpCode: z.string().trim().min(6).max(20).optional(),
  }),
});

export const refreshTokenSchema = z.object({
  body: z
    .object({
      refreshToken: z.string().optional(),
    })
    .optional(),
});

export const updateCredentialsSchema = z.object({
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required'),
      email: z.string().email('Invalid email address').optional(),
      newPassword: z
        .string()
        .min(6, 'New password must be at least 6 characters')
        .optional(),
    })
    .refine((data) => Boolean(data.email || data.newPassword), {
      message: 'Please provide a new email or a new password',
    }),
});
