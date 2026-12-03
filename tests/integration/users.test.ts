import { it, expect } from 'vitest';
import { createPrismaClient } from '../../src/db/prisma.js';
import { PrismaUserRepository } from '../../src/modules/users/prisma-repository.js';
import { createUserService } from '../../src/modules/users/service.js';

const databaseUrl = process.env.TEST_DATABASE_URL;

it.skipIf(!databaseUrl)('user_is_stable_after_restart_and_group_change', async () => {
  const vkId = (BigInt(Date.now()) * 1000n + BigInt(Math.floor(Math.random() * 1000))).toString();
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 100_000)}`;
  const firstGroup = `TEST-A-${suffix}`;
  const secondGroup = `TEST-B-${suffix}`;
  const firstClient = createPrismaClient(databaseUrl!);
  let resumedClient: ReturnType<typeof createPrismaClient> | undefined;

  try {
    await firstClient.group.createMany({
      data: [{ code: firstGroup }, { code: secondGroup }],
    });
    const firstService = createUserService(new PrismaUserRepository(firstClient));
    const initial = await firstService.getOrCreateUser(vkId);
    const subscribed = await firstService.setUserGroup(vkId, firstGroup);
    await firstService.setChangeNotifications(vkId, false);
    await firstService.setUserGroup(vkId, secondGroup);
    await firstClient.$disconnect();

    resumedClient = createPrismaClient(databaseUrl!);
    const resumedService = createUserService(new PrismaUserRepository(resumedClient));
    const resumed = await resumedService.getOrCreateUser(vkId);

    expect(subscribed.changeNotifications).toBe(true);
    expect(resumed.id).toBe(initial.id);
    expect(resumed.groupCode).toBe(secondGroup);
    expect(resumed.changeNotifications).toBe(false);
  } finally {
    const cleanupClient = resumedClient ?? firstClient;
    await cleanupClient.user.deleteMany({ where: { vkId: BigInt(vkId) } }).catch(() => undefined);
    await cleanupClient.group.deleteMany({ where: { code: { in: [firstGroup, secondGroup] } } }).catch(() => undefined);
    await cleanupClient.$disconnect();
  }
});
