import { expect, it } from 'vitest';
import { PrismaScheduleRepository } from '../../src/modules/schedule/repository.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';

it('only_shows_changes_for_previously_loaded_days', async () => {
  const lesson = (date: string, room: string) => ({
    groupCode: 'G-01', date, number: 1, subject: 'История',
    startTime: { known: true, value: '09:00' }, endTime: { known: false },
    teacher: { known: false }, address: { known: false }, room: { known: true, value: room },
    subgroup: { known: false }, note: { known: false }, source: { format: 'json', location: 'fixture' },
  });
  const rows = [{
    previousRevision: { coverage: [{ date: new Date('2026-11-30T00:00:00Z') }] },
    changes: [
      { kind: 'MODIFIED', beforeSnapshot: lesson('2026-11-30', '20'), afterSnapshot: lesson('2026-11-30', '25'), changedFields: ['room'], needsReview: false },
      { kind: 'ADDED', beforeSnapshot: null, afterSnapshot: lesson('2026-12-01', '30'), changedFields: [], needsReview: false },
    ],
  }];
  const prisma = { scheduleRevision: { async findMany() { return rows; } } } as unknown as PrismaClient;
  const text = await new PrismaScheduleRepository(prisma).getRecentChanges('G-01');
  expect(text).toContain('20 → 25');
  expect(text).not.toContain('Добавлено');
});
