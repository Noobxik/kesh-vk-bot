import 'dotenv/config';
import Fastify from 'fastify';
import { config } from './config/env.js';
import { createPrismaClient } from './db/prisma.js';
import { registerAdmin } from './platform/admin.js';
import { registerMap } from './platform/map.js';
import { registerVkApp } from './platform/vkapp.js';

const app = Fastify({ logger: process.env.NODE_ENV === 'production' });
const prisma = createPrismaClient(config.DATABASE_URL);
app.get('/health', async () => ({ status: 'ok' }));
registerMap(app, config.PUBLIC_BASE_URL);
registerVkApp(app, prisma, {
  timeZone: config.COLLEGE_TIME_ZONE,
  miniAppSecret: config.VK_MINI_APP_SECRET || null,
});
if (config.ADMIN_USERNAME && config.ADMIN_PASSWORD) {
  registerAdmin(app, prisma, { username: config.ADMIN_USERNAME, password: config.ADMIN_PASSWORD });
}
app.addHook('onClose', async () => prisma.$disconnect());
await app.listen({ host: config.HOST, port: config.PORT });
