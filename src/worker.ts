import 'dotenv/config';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig } from './config/env.js';
import { createPrismaClient } from './db/prisma.js';
import { PrismaNotificationRepository } from './modules/notifications/repository.js';
import { NotificationProcessor, NotificationWorker } from './modules/notifications/worker.js';
import { createUserService } from './modules/users/service.js';
import { PrismaUserRepository } from './modules/users/prisma-repository.js';
import { PrismaScheduleRepository } from './modules/schedule/repository.js';
import { createVkClient } from './platform/vk/client.js';
import { PrismaVkEventRepository } from './platform/vk/event-repository.js';
import { VkEventProcessor, VkEventWorker } from './platform/vk/event-worker.js';

export async function startNotificationWorker(): Promise<void> {
  const config = loadConfig(process.env);
  if (!config.vk.enabled || !config.vk.accessToken || !config.vk.groupId) {
    throw new Error('Set VK_ENABLED=true and configure VK credentials before starting the notification worker.');
  }
  const prisma = createPrismaClient(config.databaseUrl);
  const repository = new PrismaNotificationRepository(prisma);
  const vk = createVkClient({
    accessToken: config.vk.accessToken,
    groupId: config.vk.groupId,
    apiVersion: config.vk.apiVersion,
  });
  const processor = new NotificationProcessor(repository, vk.sendMessage);
  const worker = new NotificationWorker(repository, processor, {
    onError: (error) => console.error('Notification worker error.', error),
  });
  const eventRepository = new PrismaVkEventRepository(prisma);
  const usersRepository = new PrismaUserRepository(prisma);
  const users = createUserService(usersRepository);
  const schedules = new PrismaScheduleRepository(prisma);
  const eventProcessor = new VkEventProcessor(
    eventRepository,
    users,
    () => usersRepository.listAvailableGroups(),
    vk.sendMessage,
    {},
    { getSchedule: (groupCode, date) => schedules.getSchedule(groupCode, date), getChanges: (groupCode) => schedules.getRecentChanges(groupCode), timeZone: config.collegeTimeZone },
  );
  const eventWorker = new VkEventWorker(eventRepository, eventProcessor, (error) => {
    console.error('VK event worker error.', error);
  });
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    await Promise.all([worker.run(controller.signal), eventWorker.run(controller.signal)]);
  } finally {
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    await prisma.$disconnect();
  }
}

const isDirectExecution = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectExecution) {
  startNotificationWorker().catch((error: unknown) => {
    console.error('Failed to start the notification worker.', error);
    process.exitCode = 1;
  });
}
