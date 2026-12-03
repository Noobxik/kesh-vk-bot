import { expect, it } from 'vitest';
import { handleBotMessage } from '../../src/platform/vk/bot.js';

const groups = Array.from({ length: 26 }, (_, i) => `G-${String(i + 1).padStart(2, '0')}`);
const users = {
  async getOrCreateUser(vkId: string) { return { id: 'u', vkId, groupCode: 'G-01', changeNotifications: true }; },
  async setUserGroup(vkId: string, groupCode: string) { return { id: 'u', vkId, groupCode, changeNotifications: true }; },
  async setChangeNotifications() {},
};
const dependencies = { users, listAvailableGroups: async () => groups, getChanges: async () => 'Изменений нет.' };
const labels = (keyboard: { buttons: Array<Array<{ action: { label: string } }>> }) => keyboard.buttons.flat().map((button) => button.action.label);

it('main_menu_provides_schedule_changes_group_and_settings_buttons', async () => {
  const reply = await handleBotMessage('123', 'меню', dependencies);
  expect(labels(reply.keyboard)).toEqual(expect.arrayContaining(['Сегодня', 'Завтра', 'Неделя', 'Следующая неделя', 'Изменения', 'Моя группа', 'Настройки']));
});

it('group_selection_is_paginated_and_buttons_select_a_group', async () => {
  const first = await handleBotMessage('123', 'выбрать группу', dependencies);
  expect(labels(first.keyboard)).toContain('G-01');
  expect(labels(first.keyboard)).toContain('Группы 2');
  const second = await handleBotMessage('123', 'Группы 2', dependencies);
  expect(labels(second.keyboard)).toContain('G-16');
  expect(labels(second.keyboard)).toContain('Группы 1');
  const selected = await handleBotMessage('123', 'G-16', dependencies);
  expect(selected.text).toContain('G-16');
  expect(labels(selected.keyboard)).toContain('Сегодня');
});

it('settings_and_changes_have_actions_and_real_change_text', async () => {
  const settings = await handleBotMessage('123', 'Настройки', dependencies);
  expect(labels(settings.keyboard)).toEqual(expect.arrayContaining(['Уведомления вкл', 'Уведомления выкл', 'Меню']));
  const changes = await handleBotMessage('123', 'Изменения', dependencies);
  expect(changes.text).toContain('Изменений нет');
});

it('date_buttons_open_schedule_for_the_selected_date', async () => {
  const requested: string[] = [];
  const deps = {
    ...dependencies,
    now: () => new Date('2026-11-28T12:00:00Z'),
    timeZone: 'Europe/Moscow',
    getSchedule: async (_group: string, date: string) => {
      requested.push(date);
      return { status: 'loaded' as const, lessons: [] };
    },
  };
  const calendar = await handleBotMessage('123', 'Выбрать дату', deps);
  expect(labels(calendar.keyboard)).toContain('30.11.2026');
  await handleBotMessage('123', '30.11.2026', deps);
  expect(requested).toEqual(['2026-11-30']);
});
