import { it, expect } from 'vitest';

it('bot_uses_college_timezone_for_today_tomorrow_and_explicit_dates', async () => {
  const { handleMessage } = await import('../../src/platform/vk/router.js');
  const requested: string[] = [];
  const dependencies = {
    users: {
      async getOrCreateUser(vkId: string) {
        return { id: 'u1', vkId, groupCode: 'G-01', changeNotifications: true };
      },
      async setUserGroup() { throw new Error('not expected'); },
      async setChangeNotifications() {},
    },
    async listAvailableGroups() { return ['G-01']; },
    async getSchedule(groupCode: string, date: string) {
      requested.push(`${groupCode}:${date}`);
      return { status: 'not_loaded' as const, lessons: [] };
    },
    timeZone: 'Europe/Moscow',
    now: () => new Date('2026-11-26T22:30:00.000Z'),
  };

  const today = await handleMessage('123', 'сегодня', dependencies);
  const tomorrow = await handleMessage('123', 'завтра', dependencies);
  const selected = await handleMessage('123', 'дата 2026-11-30', dependencies);
  expect(requested).toEqual(['G-01:2026-11-27', 'G-01:2026-11-28', 'G-01:2026-11-30']);
  expect(today).toContain('не загружено');
  expect(tomorrow).toContain('не загружено');
  expect(selected).toContain('30 ноября');
});

it('bot_distinguishes_known_empty_days_from_unloaded_days', async () => {
  const { handleMessage } = await import('../../src/platform/vk/router.js');
  const dependencies = {
    users: {
      async getOrCreateUser(vkId: string) {
        return { id: 'u1', vkId, groupCode: 'G-01', changeNotifications: false };
      },
      async setUserGroup() { throw new Error('not expected'); },
      async setChangeNotifications() {},
    },
    async listAvailableGroups() { return ['G-01']; },
    async getSchedule(_groupCode: string, date: string) {
      return date === '2026-11-27'
        ? { status: 'loaded' as const, lessons: [] }
        : { status: 'not_loaded' as const, lessons: [] };
    },
    timeZone: 'Europe/Moscow',
    now: () => new Date('2026-11-26T22:30:00.000Z'),
  };
  expect((await handleMessage('123', 'сегодня', dependencies)).toLocaleLowerCase('ru-RU')).toContain('занятий нет');
  expect(await handleMessage('123', 'завтра', dependencies)).toContain('не загружено');
});

it('bot_week_shows_seven_dates_and_settings_can_be_changed', async () => {
  const { handleMessage } = await import('../../src/platform/vk/router.js');
  const requested: string[] = [];
  let notifications = true;
  const dependencies = {
    users: {
      async getOrCreateUser(vkId: string) {
        return { id: 'u1', vkId, groupCode: 'G-01', changeNotifications: notifications };
      },
      async setUserGroup() { throw new Error('not expected'); },
      async setChangeNotifications(_vkId: string, enabled: boolean) { notifications = enabled; },
    },
    async listAvailableGroups() { return ['G-01']; },
    async getSchedule(_groupCode: string, date: string) {
      requested.push(date);
      return { status: 'loaded' as const, lessons: [] };
    },
    timeZone: 'Europe/Moscow',
    now: () => new Date('2026-11-26T22:30:00.000Z'),
  };
  const week = await handleMessage('123', 'неделя', dependencies);
  const disabled = await handleMessage('123', 'уведомления выкл', dependencies);
  expect(requested).toEqual(Array.from({ length: 7 }, (_, index) => new Date(Date.UTC(2026, 10, 23 + index)).toISOString().slice(0, 10)));
  expect(week.toLocaleLowerCase('ru-RU')).toContain('занятий нет');
  expect(disabled).toContain('выключены');
  expect(notifications).toBe(false);
});
