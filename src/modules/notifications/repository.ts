import type { PrismaClient } from '../../generated/prisma/client.js';
import { NotificationStatus } from '../../generated/prisma/enums.js';
import type { Change } from '../schedule/model.js';
import type { NotificationJob, NotificationQueue, NotificationRepository, RecipientState } from './worker.js';

export class PrismaNotificationRepository implements NotificationRepository, NotificationQueue {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly leaseMs = 5 * 60_000,
  ) {}

  async claimDueIds(limit: number): Promise<string[]> {
    const expiredBefore = new Date(Date.now() - this.leaseMs);
    await this.prisma.notification.updateMany({
      where: { status: NotificationStatus.PROCESSING, lockedAt: { lt: expiredBefore } },
      data: { status: NotificationStatus.PENDING, lockedAt: null },
    });
    const safeLimit = Math.max(1, Math.min(Math.floor(limit), 100));
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "Notification"
      WHERE "status" = 'PENDING'::"NotificationStatus"
        AND "nextAttemptAt" <= NOW()
      ORDER BY "nextAttemptAt" ASC, "createdAt" ASC
      LIMIT ${safeLimit}
    `;
    return rows.map((row) => row.id);
  }

  async claim(notificationId: string): Promise<NotificationJob | null> {
    const claimed = await this.prisma.notification.updateMany({
      where: {
        id: notificationId,
        status: NotificationStatus.PENDING,
        nextAttemptAt: { lte: new Date() },
      },
      data: {
        status: NotificationStatus.PROCESSING,
        lockedAt: new Date(),
        attempts: { increment: 1 },
      },
    });
    if (claimed.count !== 1) return null;

    const row = await this.prisma.notification.findUnique({
      where: { id: notificationId },
      include: {
        user: { select: { vkId: true } },
        revision: { select: { groupId: true } },
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      vkId: String(row.user.vkId),
      randomId: row.randomId,
      attempts: row.attempts,
      changes: Array.isArray(row.payload) ? row.payload as unknown as Change[] : [],
    };
  }

  async getRecipientState(job: NotificationJob): Promise<RecipientState | null> {
    const row = await this.prisma.notification.findUnique({
      where: { id: job.id },
      include: {
        user: { select: { groupId: true, settings: { select: { changeNotifications: true } } } },
        revision: { select: { groupId: true } },
      },
    });
    if (!row) return null;
    return {
      enabled: row.user.settings?.changeNotifications ?? false,
      currentGroupId: row.user.groupId,
      revisionGroupId: row.revision.groupId,
    };
  }

  async markSent(notificationId: string): Promise<void> {
    const result = await this.prisma.notification.updateMany({
      where: { id: notificationId, status: NotificationStatus.PROCESSING },
      data: {
        status: NotificationStatus.SENT,
        sentAt: new Date(),
        lockedAt: null,
        lastError: null,
      },
    });
    if (result.count !== 1) throw new Error(`Notification ${notificationId} is no longer claimed.`);
  }

  async markFailed(notificationId: string, error: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { id: notificationId, status: NotificationStatus.PROCESSING },
      data: {
        status: NotificationStatus.FAILED,
        lockedAt: null,
        lastError: error.slice(0, 1_000),
      },
    });
  }

  async scheduleRetry(notificationId: string, error: string, nextAttemptAt: Date): Promise<void> {
    const result = await this.prisma.notification.updateMany({
      where: { id: notificationId, status: NotificationStatus.PROCESSING },
      data: {
        status: NotificationStatus.PENDING,
        lockedAt: null,
        nextAttemptAt,
        lastError: error.slice(0, 1_000),
      },
    });
    if (result.count !== 1) throw new Error(`Notification ${notificationId} is no longer claimed.`);
  }
}
