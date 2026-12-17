import 'dotenv/config';
import Fastify, { type FastifyInstance } from 'fastify';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig, type AppConfig } from './config/env.js';
import { createPrismaClient } from './db/prisma.js';
import { PrismaVkEventRepository } from './platform/vk/event-repository.js';
import { createCallbackHandler, type CallbackResult } from './platform/vk/callback.js';
import { registerAdmin } from './platform/admin.js';
import { registerMap } from './platform/map.js';
import { registerVkApp } from './platform/vkapp.js';

export type CallbackHandler = (payload: unknown) => Promise<CallbackResult>;

export function buildApp(config: AppConfig, callbackHandler?: CallbackHandler): FastifyInstance {
  const app = Fastify({
    logger: config.nodeEnv === 'production' ? { level: 'info' } : false,
  });

  app.get('/health', async () => ({ status: 'ok' }));
  if (callbackHandler) {
    app.post('/vk/callback', { bodyLimit: 1_048_576 }, async (request, reply) => {
      const result = await callbackHandler(request.body);
      return reply.code(result.statusCode).type('text/plain; charset=utf-8').send(result.body);
    });
  }

  return app;
}

export async function startServer(config = loadConfig(process.env)): Promise<FastifyInstance> {
  const prisma = createPrismaClient(config.databaseUrl);
  let callbackHandler: CallbackHandler | undefined;
  if (config.vk.enabled && config.vk.groupId && config.vk.secret && config.vk.confirmationToken) {
    await prisma.$connect();
    callbackHandler = createCallbackHandler({
      groupId: config.vk.groupId,
      secret: config.vk.secret,
      confirmationToken: config.vk.confirmationToken,
    }, new PrismaVkEventRepository(prisma));
  }
  const app = buildApp(config, callbackHandler);
  registerMap(app, config.publicBaseUrl);
  registerVkApp(app, prisma, {
    timeZone: config.collegeTimeZone,
    miniAppSecret: config.vk.miniAppSecret,
  });
  const adminUser = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminUser && adminPassword) registerAdmin(app, prisma, { username: adminUser, password: adminPassword });
  app.addHook('onClose', async () => prisma.$disconnect());
  await app.listen({ host: config.host, port: config.port });
  return app;
}

const isDirectExecution = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectExecution) {
  startServer().catch((error: unknown) => {
    console.error('Failed to start the VK bot server.', error);
    process.exitCode = 1;
  });
}
