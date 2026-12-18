import { z } from 'zod';

export const config = z.object({
  HOST: z.string().trim().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url().regex(/^postgres(ql)?:/),
  COLLEGE_TIME_ZONE: z.string().default('Europe/Moscow'),
  PUBLIC_BASE_URL: z.url().default('https://cash.nubuko.ru'),
  VK_MINI_APP_SECRET: z.string().optional(),
  ADMIN_USERNAME: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
}).parse(process.env);
