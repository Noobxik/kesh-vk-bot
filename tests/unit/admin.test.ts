import Fastify from 'fastify';
import { expect, it } from 'vitest';
import { registerAdmin } from '../../src/platform/admin.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';

it('admin_routes_require_credentials_and_allow_viewing_groups_after_login', async () => {
  const app = Fastify();
  const prisma = { group: { async findMany() { return [{ code: 'G-01' }]; } } } as unknown as PrismaClient;
  registerAdmin(app, prisma, { username: 'admin', password: 'secret' });
  try {
    expect((await app.inject({ url: '/admin' })).statusCode).toBe(401);
    expect((await app.inject({ url: '/admin/api/groups' })).statusCode).toBe(401);
    expect((await app.inject({ method: 'POST', url: '/admin/api/import', payload: {} })).statusCode).toBe(401);
    const authorization = `Basic ${Buffer.from('admin:secret').toString('base64')}`;
    const response = await app.inject({ url: '/admin/api/groups', headers: { authorization } });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([{ code: 'G-01' }]);
  } finally { await app.close(); }
});
