import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
// Load root .env (C:\Users\Admin\orca\workspaces\vibe-blog\.env)
dotenv.config({ path: path.resolve(currentDir, '../../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  DB_HOST: z.string().min(1).default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1).default('vibe_user'),
  DB_PASSWORD: z.string().min(1).default('vibe_password'),
  DB_NAME: z.string().min(1).default('vibe_blog'),

  REDIS_HOST: z.string().min(1).default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),

  ADMIN_EMAIL: z.string().email().default('admin@vibeblog.dev'),
  ADMIN_PASSWORD: z
    .string()
    .min(8, 'ADMIN_PASSWORD must be at least 8 characters')
    .default('Admin@123456!Strong'),

  CLOUDINARY_CLOUD_NAME: z.string().min(1).default('your_cloud_name'),
  CLOUDINARY_API_KEY: z.string().min(1).default('your_api_key'),
  CLOUDINARY_API_SECRET: z.string().min(1).default('your_api_secret'),

  RESEND_API_KEY: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  MAIL_FROM: z.string().default('The Margin <newsletter@themargin.editorial>'),
  PUBLIC_APP_URL: z.string().default('http://localhost:5173'),

  SENTRY_DSN: z.string().optional().default(''),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error(
    'Invalid environment variables:',
    parsedEnv.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const env = {
  nodeEnv: parsedEnv.data.NODE_ENV,
  isProduction: parsedEnv.data.NODE_ENV === 'production',
  port: parsedEnv.data.PORT,
  corsOrigin: parsedEnv.data.CORS_ORIGIN,
  db: {
    host: parsedEnv.data.DB_HOST,
    port: parsedEnv.data.DB_PORT,
    user: parsedEnv.data.DB_USER,
    password: parsedEnv.data.DB_PASSWORD,
    name: parsedEnv.data.DB_NAME,
  },
  redis: {
    host: parsedEnv.data.REDIS_HOST,
    port: parsedEnv.data.REDIS_PORT,
    password: parsedEnv.data.REDIS_PASSWORD || undefined,
  },
  jwt: {
    accessSecret: parsedEnv.data.JWT_ACCESS_SECRET,
    refreshSecret: parsedEnv.data.JWT_REFRESH_SECRET,
  },
  admin: {
    email: parsedEnv.data.ADMIN_EMAIL,
    password: parsedEnv.data.ADMIN_PASSWORD,
  },
  cloudinary: {
    cloudName: parsedEnv.data.CLOUDINARY_CLOUD_NAME,
    apiKey: parsedEnv.data.CLOUDINARY_API_KEY,
    apiSecret: parsedEnv.data.CLOUDINARY_API_SECRET,
  },
  mail: {
    resendApiKey: parsedEnv.data.RESEND_API_KEY,
    smtpHost: parsedEnv.data.SMTP_HOST,
    smtpPort: parsedEnv.data.SMTP_PORT,
    smtpUser: parsedEnv.data.SMTP_USER,
    smtpPass: parsedEnv.data.SMTP_PASS,
    from: parsedEnv.data.MAIL_FROM,
    publicAppUrl: parsedEnv.data.PUBLIC_APP_URL,
  },
  observability: {
    sentryDsn: parsedEnv.data.SENTRY_DSN,
  },
};
