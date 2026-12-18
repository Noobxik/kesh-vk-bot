import { z } from 'zod';

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_MODE: z.enum(['server', 'worker', 'import']).default('server'),
  HOST: z.string().trim().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  DATABASE_URL: z.url().refine(
    (value) => value.startsWith('postgres://') || value.startsWith('postgresql://'),
    'DATABASE_URL must use the postgres:// or postgresql:// protocol',
  ),
  COLLEGE_TIME_ZONE: z.string().trim().min(1).default('Europe/Moscow').refine((value) => {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, 'COLLEGE_TIME_ZONE must be a valid IANA time zone'),
  VK_ENABLED: z.stringbool().default(false),
  VK_GROUP_ID: z.string().trim().default(''),
  VK_CONFIRMATION_TOKEN: z.string().trim().default(''),
  VK_SECRET: z.string().trim().default(''),
  VK_ACCESS_TOKEN: z.string().trim().default(''),
  VK_API_VERSION: z.string().trim().min(1).default('5.199'),
  VK_MINI_APP_SECRET: z.string().trim().default(''),
  PUBLIC_BASE_URL: z.string().trim().min(1).default('https://cash.nubuko.ru'),
  ADMIN_VK_IDS: z.string().trim().default(''),
});

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production';
  mode: 'server' | 'worker' | 'import';
  host: string;
  port: number;
  databaseUrl: string;
  collegeTimeZone: string;
  vk: {
    enabled: boolean;
    groupId: number | null;
    confirmationToken: string | null;
    secret: string | null;
    accessToken: string | null;
    apiVersion: string;
    miniAppSecret: string | null;
  };
  adminVkIds: number[];
  publicBaseUrl: string;
};

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  if (!env.DATABASE_URL?.trim()) {
    throw new Error('DATABASE_URL is required. Set it before starting the application.');
  }

  const parsed = environmentSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid application configuration:\n${details}`);
  }

  const value = parsed.data;
  const groupId = value.VK_GROUP_ID === '' ? null : Number(value.VK_GROUP_ID);
  if (groupId !== null && (!Number.isSafeInteger(groupId) || groupId <= 0)) {
    throw new Error('VK_GROUP_ID must be a positive integer.');
  }

  const adminVkIds = value.ADMIN_VK_IDS === ''
    ? []
    : value.ADMIN_VK_IDS.split(/[\s,]+/).map((item) => Number(item));
  if (adminVkIds.some((id) => !Number.isSafeInteger(id) || id <= 0)) {
    throw new Error('ADMIN_VK_IDS must contain positive VK user IDs separated by commas.');
  }

  if (value.VK_ENABLED) {
    const missing = [
      ['VK_GROUP_ID', groupId],
      ['VK_CONFIRMATION_TOKEN', value.VK_CONFIRMATION_TOKEN],
      ['VK_SECRET', value.VK_SECRET],
      ['VK_ACCESS_TOKEN', value.VK_ACCESS_TOKEN],
    ].filter(([, item]) => !item).map(([key]) => key);
    if (missing.length > 0) {
      throw new Error(`VK_ENABLED requires: ${missing.join(', ')}.`);
    }
  }

  return {
    nodeEnv: value.NODE_ENV,
    mode: value.APP_MODE,
    host: value.HOST,
    port: value.PORT,
    databaseUrl: value.DATABASE_URL,
    collegeTimeZone: value.COLLEGE_TIME_ZONE,
    vk: {
      enabled: value.VK_ENABLED,
      groupId,
      confirmationToken: value.VK_CONFIRMATION_TOKEN || null,
      secret: value.VK_SECRET || null,
      accessToken: value.VK_ACCESS_TOKEN || null,
      apiVersion: value.VK_API_VERSION,
      miniAppSecret: value.VK_MINI_APP_SECRET || null,
    },
    adminVkIds,
    publicBaseUrl: value.PUBLIC_BASE_URL,
  };
}
