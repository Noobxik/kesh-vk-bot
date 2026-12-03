import { expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createPrismaClient } from '../../src/db/prisma.js';
import { createImportService } from '../../src/modules/import/service.js';
import { PrismaNotificationRepository } from '../../src/modules/notifications/repository.js';
import { NotificationProcessor } from '../../src/modules/notifications/worker.js';
import { PrismaScheduleRepository } from '../../src/modules/schedule/repository.js';

const databaseUrl = process.env.TEST_DATABASE_URL;

it.skipIf(!databaseUrl)('publishes changes atomically, avoids duplicates and allows restoring an earlier file', async () => {
  const prisma = createPrismaClient(databaseUrl!);
  const imports = createImportService(prisma);
  const groupCode = `TEST-${randomUUID()}`;
  const date = '2026-12-03';
  const scope = { weekStart: '2026-11-30', mode: 'partial_dates' as const, areas: [{ groupCode, date }], confirmedEmptyAreas: [] };
  const lesson = (number: number, subject: string, teacher: string, time: string, room: string) => ({
    number, subject, teacher, time, room, address: 'Корпус А', note: null,
  });
  const first = [lesson(1, 'Алгебра', 'Иванова', '09:00-10:30', '20'), lesson(2, 'История', 'Петров', '10:40-12:10', '21')];
  const second = [lesson(1, 'Алгебра', 'Сидорова', '09:00-10:00', '25')];
  const file = (lessons: typeof first) => new TextEncoder().encode(JSON.stringify({ group: groupCode, days: { 'Четверг': lessons } }));
  async function prepare(lessons: typeof first) {
    const draft = await imports.prepareImport(file(lessons), 'json', 'synthetic.json', scope);
    expect(draft.issues.filter((issue) => issue.blocking)).toEqual([]);
    const preview = await imports.previewImport(draft.draftId);
    expect(preview.issues.filter((issue) => issue.blocking)).toEqual([]);
    return { draftId: draft.draftId, preview };
  }
  try {
    const initial = await prepare(first);
    const base = await imports.publishImport(initial.draftId, initial.preview.previewToken);
    expect(base.notificationCount).toBe(0);

    const group = await prisma.group.findUniqueOrThrow({ where: { code: groupCode } });
    const subscriber = await prisma.user.create({ data: { vkId: BigInt('7' + Date.now()), groupId: group.id, settings: { create: { changeNotifications: true } } } });
    await prisma.user.create({ data: { vkId: BigInt('8' + Date.now()), groupId: group.id, settings: { create: { changeNotifications: false } } } });

    const updated = await prepare(second);
    expect(updated.preview.changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'modified', changedFields: expect.arrayContaining(['teacher', 'endTime', 'room']) }),
      expect.objectContaining({ kind: 'removed' }),
    ]));
    const failingPrisma = prisma.$extends({
      query: { notification: { async create() { throw new Error('injected notification failure'); } } },
    });
    const failingImports = createImportService(failingPrisma as unknown as typeof prisma);
    await expect(failingImports.publishImport(updated.draftId, updated.preview.previewToken)).rejects.toThrow('injected notification failure');
    expect((await new PrismaScheduleRepository(prisma).getSchedule(groupCode, date)).lessons).toHaveLength(2);
    expect(await prisma.notification.count({ where: { revision: { groupId: group.id } } })).toBe(0);
    expect(await prisma.scheduleRevision.count({ where: { groupId: group.id } })).toBe(1);
    const published = await imports.publishImport(updated.draftId, updated.preview.previewToken);
    expect(published.notificationCount).toBe(1);
    const notifications = await prisma.notification.findMany({ where: { revisionId: published.revisionIds[0] } });
    expect(notifications).toHaveLength(1);
    expect(notifications[0]!.userId).toBe(subscriber.id);
    const messages: string[] = [];
    const processor = new NotificationProcessor(new PrismaNotificationRepository(prisma), async (_vkId, text) => { messages.push(text); });
    expect(await processor.processNotification(notifications[0]!.id)).toBe('sent');
    expect(messages[0]).toContain('Иванова → Сидорова');
    expect(messages[0]).toContain('10:30 → 10:00');
    expect(messages[0]).toContain('Отменено');
    expect((await new PrismaScheduleRepository(prisma).getSchedule(groupCode, date)).lessons).toHaveLength(1);

    const duplicate = await prepare(second);
    const duplicated = await imports.publishImport(duplicate.draftId, duplicate.preview.previewToken);
    expect(duplicated.notificationCount).toBe(0);
    expect(duplicated.revisionIds).toEqual(published.revisionIds);

    const restored = await prepare(first);
    const restoredResult = await imports.publishImport(restored.draftId, restored.preview.previewToken);
    expect(restoredResult.revisionIds).not.toEqual(base.revisionIds);
    expect(restoredResult.notificationCount).toBe(1);
    expect((await new PrismaScheduleRepository(prisma).getSchedule(groupCode, date)).lessons).toHaveLength(2);

    const stale = await prepare([lesson(1, 'Алгебра', 'Орлова', '09:00-10:00', '25')]);
    const current = await prepare(second);
    await imports.publishImport(current.draftId, current.preview.previewToken);
    await expect(imports.publishImport(stale.draftId, stale.preview.previewToken)).rejects.toThrow(/changed since preview/i);
    const afterStale = await new PrismaScheduleRepository(prisma).getSchedule(groupCode, date);
    expect(afterStale.lessons[0]?.teacher).toEqual({ known: true, value: 'Сидорова' });
  } finally {
    await prisma.$disconnect();
  }
}, 30_000);
