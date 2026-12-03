import { it, expect } from 'vitest';

function changedLesson() {
  return {
    groupCode: 'G-01',
    date: '2026-11-26',
    number: 3,
    startTime: { known: true, value: '10:00' },
    endTime: { known: false },
    subject: 'Алгебра',
    teacher: { known: true, value: 'Пример А.А.' },
    address: { known: true, value: 'Корпус A' },
    room: { known: true, value: '25' },
    subgroup: { known: false },
    note: { known: false },
    source: { format: 'json', location: 'fixture' },
  };
}

it('notification_contains_old_and_new_fields', async () => {
  const { renderChanges } = await import('../../src/modules/notifications/renderer.js');
  const before = { ...changedLesson(), room: { known: true, value: '20' }, teacher: { known: true, value: 'Пример Б.Б.' } };
  const after = changedLesson();
  const message = renderChanges([{
    kind: 'modified',
    before,
    after,
    changedFields: ['room', 'teacher'],
    needsReview: false,
  }]);
  expect(message).toContain('G-01');
  expect(message).toContain('26 ноября');
  expect(message).toContain('20 → 25');
  expect(message).toContain('Пример Б.Б. → Пример А.А.');
});

it('worker_reuses_random_id_after_timeout_and_stops_at_attempt_limit', async () => {
  const { NotificationProcessor } = await import('../../src/modules/notifications/worker.js');
  let status: 'PENDING' | 'SENT' | 'FAILED' = 'PENDING';
  let attempts = 0;
  const randomIds: number[] = [];
  const scheduled: number[] = [];
  const repository = {
    async claim() {
      if (status !== 'PENDING') return null;
      attempts++;
      return { id: 'n-1', vkId: '123', randomId: 555, attempts, changes: [] };
    },
    async getRecipientState() { return { enabled: true, currentGroupId: 'g-1', revisionGroupId: 'g-1' }; },
    async markSent() { status = 'SENT'; },
    async markFailed() { status = 'FAILED'; },
    async scheduleRetry(_id: string, _error: string, nextAttemptAt: Date) {
      scheduled.push(nextAttemptAt.getTime());
      if (attempts >= 2) status = 'FAILED';
    },
  };
  const processor = new NotificationProcessor(repository, async (_vkId, _text, randomId) => {
    randomIds.push(randomId);
    throw new Error('network timeout');
  }, { maxAttempts: 2, now: () => new Date('2026-11-26T10:00:00.000Z') });

  expect(await processor.processNotification('n-1')).toBe('retry_scheduled');
  expect(await processor.processNotification('n-1')).toBe('failed');
  expect(await processor.processNotification('n-1')).toBe('skipped');
  expect(randomIds).toEqual([555, 555]);
  expect(scheduled).toHaveLength(1);
  expect(status).toBe('FAILED');
});

it('worker_skips_unsubscribed_users_and_group_changes', async () => {
  const { NotificationProcessor } = await import('../../src/modules/notifications/worker.js');
  const sent: string[] = [];
  const failed: string[] = [];
  const jobs = [
    { id: 'n-off', vkId: '101', randomId: 1, attempts: 1, changes: [] },
    { id: 'n-moved', vkId: '102', randomId: 2, attempts: 1, changes: [] },
  ];
  const repository = {
    async claim(id: string) { return jobs.find((job) => job.id === id) ?? null; },
    async getRecipientState(job: { id: string }) {
      return job.id === 'n-off'
        ? { enabled: false, currentGroupId: 'g-1', revisionGroupId: 'g-1' }
        : { enabled: true, currentGroupId: 'g-2', revisionGroupId: 'g-1' };
    },
    async markSent() {},
    async markFailed(id: string) { failed.push(id); },
    async scheduleRetry() {},
  };
  const processor = new NotificationProcessor(repository, async (vkId) => { sent.push(vkId); });
  expect(await processor.processNotification('n-off')).toBe('skipped');
  expect(await processor.processNotification('n-moved')).toBe('skipped');
  expect(sent).toEqual([]);
  expect(failed).toEqual(['n-off', 'n-moved']);
});
