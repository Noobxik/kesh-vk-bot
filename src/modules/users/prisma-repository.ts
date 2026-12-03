import type { PrismaClient } from '../../generated/prisma/client.js';
import type { UserProfile, UserRepository } from './service.js';

const userRelations = {
  group: { select: { code: true } },
  settings: { select: { changeNotifications: true } },
} as const;

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getOrCreateUser(vkId: string): Promise<UserProfile> {
    const user = await this.prisma.user.upsert({
      where: { vkId: BigInt(vkId) },
      update: {},
      create: {
        vkId: BigInt(vkId),
        settings: { create: { changeNotifications: false } },
      },
      include: userRelations,
    });
    return toUserProfile(user);
  }

  async setUserGroup(vkId: string, groupCode: string): Promise<UserProfile> {
    const numericVkId = BigInt(vkId);
    return this.prisma.$transaction(async (transaction) => {
      const group = await transaction.group.findUnique({
        where: { code: groupCode },
        select: { id: true, active: true },
      });
      if (!group?.active) {
        throw new Error(`Group "${groupCode}" is not available.`);
      }

      const current = await transaction.user.upsert({
        where: { vkId: numericVkId },
        update: {},
        create: {
          vkId: numericVkId,
          settings: { create: { changeNotifications: false } },
        },
        include: userRelations,
      });
      const enableOnFirstSelection = current.groupId === null;
      const updated = await transaction.user.update({
        where: { vkId: numericVkId },
        data: {
          group: { connect: { id: group.id } },
          settings: {
            upsert: {
              create: { changeNotifications: enableOnFirstSelection },
              update: {
                changeNotifications: enableOnFirstSelection
                  ? true
                  : current.settings?.changeNotifications ?? false,
              },
            },
          },
        },
        include: userRelations,
      });
      return toUserProfile(updated);
    });
  }

  async setChangeNotifications(vkId: string, enabled: boolean): Promise<void> {
    const numericVkId = BigInt(vkId);
    await this.prisma.user.upsert({
      where: { vkId: numericVkId },
      update: {},
      create: {
        vkId: numericVkId,
        settings: { create: { changeNotifications: enabled } },
      },
      select: { id: true },
    });
    await this.prisma.user.update({
      where: { vkId: numericVkId },
      data: {
        settings: {
          upsert: {
            create: { changeNotifications: enabled },
            update: { changeNotifications: enabled },
          },
        },
      },
    });
  }

  async listAvailableGroups(): Promise<string[]> {
    const groups = await this.prisma.group.findMany({
      where: { active: true },
      orderBy: { code: 'asc' },
      select: { code: true },
    });
    return groups.map((group) => group.code);
  }
}

function toUserProfile(user: {
  id: string;
  vkId: bigint;
  group: { code: string } | null;
  settings: { changeNotifications: boolean } | null;
}): UserProfile {
  return {
    id: user.id,
    vkId: String(user.vkId),
    groupCode: user.group?.code ?? null,
    changeNotifications: user.settings?.changeNotifications ?? false,
  };
}
