import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  APP_MODE: z.enum(['demo', 'production']).default('demo'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  PUBLIC_API_URL: z.string().url().default('http://localhost:5000'),

  JWT_SECRET: z.string().min(16).default('thikkoro-demo-secret-change-in-production-min-32-chars'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  DB_PROVIDER: z.enum(['memory', 'postgres']).default('memory'),
  PAYMENT_PROVIDER: z.enum(['mock', 'bkash']).default('mock'),
  SMS_PROVIDER: z.enum(['mock', 'sslwireless']).default('mock'),
  STORAGE_PROVIDER: z.enum(['local', 'cloudinary']).default('local'),

  DEMO_FIXED_OTP: z.string().regex(/^\d{4,8}$/).default('123456'),
  DEMO_DATA_FILE: z.string().default(process.env.VERCEL ? '/tmp/thikkoro-demo-db.json' : './.data/demo-db.json'),
  DEMO_AUTO_SEED: z
    .string()
    .transform((v) => v.toLowerCase() !== 'false')
    .default('true'),

  LOCAL_UPLOAD_DIR: z.string().default(process.env.VERCEL ? '/tmp/thikkoro-uploads' : './uploads'),

  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),

  BKASH_BASE_URL: z.string().optional(),
  BKASH_APP_KEY: z.string().optional(),
  BKASH_APP_SECRET: z.string().optional(),
  BKASH_USERNAME: z.string().optional(),
  BKASH_PASSWORD: z.string().optional(),

  SSL_SMS_API_TOKEN: z.string().optional(),
  SSL_SMS_SID: z.string().optional(),

  CLOUDINARY_URL: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema> & {
  corsOriginList: string[];
  isDemo: boolean;
  isProduction: boolean;
};

function loadEnv(): AppEnv {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
    process.exit(1);
  }

  const data = parsed.data;
  const isDemo = data.APP_MODE === 'demo';
  const isProduction = data.APP_MODE === 'production';

  // Production fail-fast guards
  if (isProduction) {
    const errors: string[] = [];
    if (data.JWT_SECRET.includes('demo-secret') || data.JWT_SECRET.length < 32) {
      errors.push('JWT_SECRET must be a strong >=32 char secret in production.');
    }
    if (data.DB_PROVIDER === 'memory') {
      errors.push('DB_PROVIDER cannot be "memory" in production mode.');
    }
    if (data.DB_PROVIDER === 'postgres' && !data.DATABASE_URL) {
      errors.push('DATABASE_URL is required when DB_PROVIDER="postgres".');
    }
    if (data.PAYMENT_PROVIDER === 'bkash' && (!data.BKASH_APP_KEY || !data.BKASH_APP_SECRET)) {
      errors.push('bKash credentials are required when PAYMENT_PROVIDER="bkash".');
    }
    if (data.SMS_PROVIDER === 'sslwireless' && !data.SSL_SMS_API_TOKEN) {
      errors.push('SSL_SMS_API_TOKEN is required when SMS_PROVIDER="sslwireless".');
    }
    if (data.STORAGE_PROVIDER === 'cloudinary' && !data.CLOUDINARY_URL) {
      errors.push('CLOUDINARY_URL is required when STORAGE_PROVIDER="cloudinary".');
    }
    if (errors.length > 0) {
      console.error('Production configuration errors:\n- ' + errors.join('\n- '));
      process.exit(1);
    }
  }

  // Helpful fallback check for postgres without URL in demo mode
  let resolvedDbProvider = data.DB_PROVIDER;
  if (isDemo && data.DB_PROVIDER === 'postgres' && !data.DATABASE_URL) {
    console.warn('[env] DB_PROVIDER="postgres" set without DATABASE_URL; falling back to "memory" in demo mode.');
    resolvedDbProvider = 'memory';
  }

  return {
    ...data,
    DB_PROVIDER: resolvedDbProvider,
    corsOriginList: data.CORS_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    isDemo,
    isProduction,
  };
}

export const env: AppEnv = loadEnv();
