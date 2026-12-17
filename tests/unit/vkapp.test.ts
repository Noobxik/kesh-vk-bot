import { createHmac } from 'node:crypto';
import Fastify from 'fastify';
import { expect, it } from 'vitest';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { registerVkApp, verifyVkLaunchParams } from '../../src/platform/vkapp.js';

function signLaunchParams(params: Record<string, string>, secret: string): string {
  const entries = Object.entries(params)
    .filter(([key]) => key.startsWith('vk_'))
    .sort(([a], [b]) => a.localeCompare(b, 'en-US'));
  const canonical = new URLSearchParams(entries).toString();
  const sign = createHmac('sha256', secret)
    .update(canonical)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  return `${new URLSearchParams({ ...params, sign }).toString()}`;
}

it('verifies_signed_vk_launch_params_and_rejects_tampered_ones', () => {
  const secret = 'test-vk-mini-app-secret';
  const query = signLaunchParams({ vk_user_id: '123456', vk_app_id: '51999999', vk_platform: 'mobile_android' }, secret);
  expect(verifyVkLaunchParams(query, secret)).toBe('123456');
  expect(verifyVkLaunchParams(query.replace('123456', '999999'), secret)).toBeNull();
  expect(verifyVkLaunchParams(query, 'wrong-secret')).toBeNull();
});

it('serves_vkapp_page_and_bootstrap_and_schedule_endpoints', async () => {
  const app = Fastify();
  const prisma = {
    group: {
      async findMany() { return [{ code: '23ЗЕУ4-1Д' }]; },
      async findUnique() { return null; },
    },
    scheduleHead: {
      async findMany() { return [{ weekStart: new Date('2026-11-30T00:00:00Z') }]; },
      async findUnique() { return null; },
    },
    scheduleCoverage: { async findUnique() { return null; } },
    lesson: { async findMany() { return []; } },
    scheduleRevision: { async findMany() { return []; } },
  } as unknown as PrismaClient;

  registerVkApp(app, prisma, { timeZone: 'Europe/Moscow', miniAppSecret: null });
  try {
    const page = await app.inject({ url: '/vkapp' });
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('Колледж');
    expect(page.body).toContain('VKWebAppInit');

    const boot = await app.inject({ url: '/api/vkapp/bootstrap' });
    expect(boot.statusCode).toBe(200);
    expect(boot.json()).toMatchObject({
      groups: ['23ЗЕУ4-1Д'],
      weeks: ['2026-11-30'],
      vkUser: null,
    });

    const sched = await app.inject({ url: '/api/vkapp/schedule?group=23ЗЕУ4-1Д&date=2026-12-03' });
    expect(sched.statusCode).toBe(200);
    expect(sched.json()).toMatchObject({ date: '2026-12-03', status: 'not_loaded', lessons: [] });
  } finally {
    await app.close();
  }
});
