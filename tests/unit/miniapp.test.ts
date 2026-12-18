import { createHmac } from 'node:crypto';
import Fastify from 'fastify';
import { describe, expect, test } from 'vitest';
import { registerMap } from '../../src/platform/map.js';
import { verifyVkLaunchParams } from '../../src/platform/vkapp.js';

function signLaunchParams(params: Record<string, string>, secret: string): string {
  const vkEntries = Object.entries(params)
    .filter(([key]) => key.startsWith('vk_'))
    .sort(([a], [b]) => a.localeCompare(b, 'en-US'));
  const checkString = new URLSearchParams(vkEntries).toString();
  const sign = createHmac('sha256', secret)
    .update(checkString)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return new URLSearchParams({ ...params, sign }).toString();
}

describe('vkapp launch params verification', () => {
  const secret = 'test-mini-app-secret';

  test('accepts valid signed vk launch params', () => {
    const query = signLaunchParams({ vk_user_id: '123456', vk_app_id: '999', vk_platform: 'mobile_android' }, secret);
    expect(verifyVkLaunchParams(query, secret)).toBe('123456');
  });

  test('rejects tampered signature', () => {
    const query = signLaunchParams({ vk_user_id: '123456', vk_app_id: '999' }, secret).replace('123456', '654321');
    expect(verifyVkLaunchParams(query, secret)).toBeNull();
  });
});

describe('registerMap routes', () => {
  test('serves /map, /map/qr, and /api/map/building', async () => {
    const app = Fastify();
    registerMap(app, 'https://cash.nubuko.ru');

    const mapRes = await app.inject({ method: 'GET', url: '/map' });
    expect(mapRes.statusCode).toBe(200);
    expect(mapRes.headers['content-type']).toContain('text/html');

    const qrRes = await app.inject({ method: 'GET', url: '/map/qr' });
    expect(qrRes.statusCode).toBe(200);
    expect(qrRes.headers['content-type']).toContain('text/html');

    const bldRes = await app.inject({ method: 'GET', url: '/api/map/building' });
    expect(bldRes.statusCode).toBe(200);
  });
});
