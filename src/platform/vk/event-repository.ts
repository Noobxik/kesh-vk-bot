import type { PrismaClient } from '../../generated/prisma/client.js';
import { Prisma } from '../../generated/prisma/client.js';
import { VkEventStatus } from '../../generated/prisma/enums.js';
import type { CallbackQueue } from './callback.js';

export type VkEventJob = {
  eventId: string;
  groupId: number;
  eventType: string;
  attempts: number;
  vkId: string;
  text: string;
};

export class PrismaVkEventRepository implements CallbackQueue {
  constructor(private readonly prisma: PrismaClient, private readonly leaseMs = 5 * 60_000) {}

  async enqueue(event: Parameters<CallbackQueue['enqueue']>[0]): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${event.payload.vkId}), hashtext('vk-event-order'))::text`;
      await transaction.processedVkEvent.createMany({
        data: [{
          eventId: event.eventId,
          groupId: event.groupId,
          eventType: event.eventType,
          payload: toInputJson(event.payload),
        }],
        skipDuplicates: true,
      });
    });
  }

  async claimDueIds(limit: number): Promise<string[]> {
    const expiredBefore = new Date(Date.now() - this.leaseMs);
    await this.prisma.processedVkEvent.updateMany({
      where: { status: VkEventStatus.PROCESSING, lockedAt: { lt: expiredBefore } },
      data: { status: VkEventStatus.RECEIVED, lockedAt: null },
    });
    const safeLimit = Math.max(1, Math.min(Math.floor(limit), 100));
    const rows = await this.prisma.$queryRaw<Array<{ eventId: string }>>`
      SELECT queued."eventId"
      FROM "ProcessedVkEvent" AS queued
      WHERE queued."status" = 'RECEIVED'::"VkEventStatus"
        AND queued."nextAttemptAt" <= NOW()
        AND NOT EXISTS (
          SELECT 1
          FROM "ProcessedVkEvent" AS earlier
          WHERE earlier."payload" ->> 'vkId' = queued."payload" ->> 'vkId'
            AND earlier."queueSequence" < queued."queueSequence"
            AND earlier."status" IN ('RECEIVED'::"VkEventStatus", 'PROCESSING'::"VkEventStatus")
        )
      ORDER BY queued."queueSequence" ASC
      LIMIT ${safeLimit}
    `;
    return rows.map((row) => row.eventId);
  }

  async claim(eventId: string): Promise<VkEventJob | null> {
    return this.prisma.$transaction(async (transaction) => {
      const row = await transaction.processedVkEvent.findUnique({ where: { eventId } });
      if (!row || row.status !== VkEventStatus.RECEIVED || row.nextAttemptAt > new Date()) return null;
      const payload = typeof row.payload === 'object' && row.payload !== null && !Array.isArray(row.payload)
        ? row.payload as Record<string, unknown>
        : {};
      const vkId = typeof payload.vkId === 'string' ? payload.vkId : '';
      const text = typeof payload.text === 'string' ? payload.text : '';
      if (!/^[1-9]\d{0,19}$/.test(vkId)) {
        await transaction.processedVkEvent.updateMany({
          where: { eventId, status: VkEventStatus.RECEIVED },
          data: { status: VkEventStatus.FAILED, lastError: 'Stored VK event has an invalid user ID.' },
        });
        return null;
      }

      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${vkId}), hashtext('vk-event-order'))::text`;
      const earlier = await transaction.$queryRaw<Array<{ eventId: string }>>`
        SELECT "eventId"
        FROM "ProcessedVkEvent"
        WHERE "payload" ->> 'vkId' = ${vkId}
          AND "queueSequence" < ${row.queueSequence}
          AND "status" IN ('RECEIVED'::"VkEventStatus", 'PROCESSING'::"VkEventStatus")
        LIMIT 1
      `;
      if (earlier.length > 0) return null;

      const claimedAt = new Date();
      const claimed = await transaction.processedVkEvent.updateMany({
        where: { eventId, status: VkEventStatus.RECEIVED, nextAttemptAt: { lte: claimedAt } },
        data: { status: VkEventStatus.PROCESSING, lockedAt: claimedAt, attempts: { increment: 1 } },
      });
      if (claimed.count !== 1) return null;
      return { eventId: row.eventId, groupId: row.groupId, eventType: row.eventType, attempts: row.attempts + 1, vkId, text };
    });
  }

  async markProcessed(eventId: string): Promise<void> {
    await this.prisma.processedVkEvent.updateMany({
      where: { eventId, status: VkEventStatus.PROCESSING },
      data: {
        status: VkEventStatus.PROCESSED,
        processedAt: new Date(),
        lockedAt: null,
        payload: toInputJson({}),
        lastError: null,
      },
    });
  }

  async scheduleRetry(eventId: string, message: string, nextAttemptAt: Date): Promise<void> {
    await this.prisma.processedVkEvent.updateMany({
      where: { eventId, status: VkEventStatus.PROCESSING },
      data: {
        status: VkEventStatus.RECEIVED,
        lockedAt: null,
        nextAttemptAt,
        lastError: message.slice(0, 1_000),
      },
    });
  }

  async markFailed(eventId: string, message: string): Promise<void> {
    await this.prisma.processedVkEvent.updateMany({
      where: { eventId, status: VkEventStatus.PROCESSING },
      data: {
        status: VkEventStatus.FAILED,
        lockedAt: null,
        payload: toInputJson({}),
        lastError: message.slice(0, 1_000),
      },
    });
  }
}

function toInputJson(value: unknown): Prisma.InputJsonValue {
  const parsed: unknown = JSON.parse(JSON.stringify(value));
  return parsed === null
    ? Prisma.JsonNull as unknown as Prisma.InputJsonValue
    : parsed as Prisma.InputJsonValue;
}
