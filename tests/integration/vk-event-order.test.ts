import { it, expect } from 'vitest';
import { createPrismaClient } from '../../src/db/prisma.js';
import { PrismaVkEventRepository } from '../../src/platform/vk/event-repository.js';

const databaseUrl = process.env.TEST_DATABASE_URL;

it.skipIf(!databaseUrl)('vk_events_for_one_user_wait_for_earlier_retry_to_finish', async () => {
  const prisma = createPrismaClient(databaseUrl!);
  const repository = new PrismaVkEventRepository(prisma);
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 100_000)}`;
  const eventIds = [`evt-order-a-${suffix}`, `evt-order-b-${suffix}`];
  const vkId = `${1_000_000_000 + Math.floor(Math.random() * 1_000_000_000)}`;

  try {
    await repository.enqueue({
      eventId: eventIds[0]!,
      groupId: 123,
      eventType: 'message_new',
      payload: { vkId, text: 'группа A' },
    });
    await repository.enqueue({
      eventId: eventIds[1]!,
      groupId: 123,
      eventType: 'message_new',
      payload: { vkId, text: 'группа B' },
    });

    const firstDue = await repository.claimDueIds(100);
    expect(firstDue).toContain(eventIds[0]);
    expect(firstDue).not.toContain(eventIds[1]);

    expect(await repository.claim(eventIds[0]!)).toMatchObject({ eventId: eventIds[0], vkId, text: 'группа A' });
    expect(await repository.claim(eventIds[1]!)).toBeNull();

    await repository.markProcessed(eventIds[0]!);
    expect(await repository.claim(eventIds[1]!)).toMatchObject({ eventId: eventIds[1], vkId, text: 'группа B' });
    await repository.markProcessed(eventIds[1]!);
  } finally {
    await prisma.processedVkEvent.deleteMany({ where: { eventId: { in: eventIds } } });
    await prisma.$disconnect();
  }
});
