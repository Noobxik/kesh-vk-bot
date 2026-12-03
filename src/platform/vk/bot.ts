import { handleMessage, type RouterDependencies } from './router.js';

export type VkKeyboard = {
  one_time: false;
  buttons: Array<Array<{ action: { type: 'text'; label: string }; color: 'primary' | 'secondary' | 'positive' }>>;
};
export type BotReply = { text: string; keyboard: VkKeyboard };
export type BotDependencies = RouterDependencies & { getChanges?: (groupCode: string) => Promise<string> };

const PAGE_SIZE = 15;
const button = (label: string, color: 'primary' | 'secondary' | 'positive' = 'secondary') => ({
  action: { type: 'text' as const, label }, color,
});
const mainKeyboard = (): VkKeyboard => ({ one_time: false, buttons: [
  [button('Сегодня', 'primary'), button('Завтра', 'primary')],
  [button('Неделя'), button('Следующая неделя')],
  [button('Выбрать дату'), button('Изменения')],
  [button('Моя группа'), button('Настройки')],
] });
const settingsKeyboard = (): VkKeyboard => ({ one_time: false, buttons: [
  [button('Уведомления вкл', 'positive'), button('Уведомления выкл')],
  [button('Выбрать группу'), button('Меню', 'primary')],
] });
const groupKeyboard = (groups: string[], page: number): VkKeyboard => {
  const total = Math.max(1, Math.ceil(groups.length / PAGE_SIZE));
  const current = Math.max(1, Math.min(page, total));
  const selected = groups.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const rows: VkKeyboard['buttons'] = [];
  for (let i = 0; i < selected.length; i += 3) rows.push(selected.slice(i, i + 3).map((group) => button(group)));
  const navigation = [];
  if (current > 1) navigation.push(button(`Группы ${current - 1}`, 'primary'));
  if (current < total) navigation.push(button(`Группы ${current + 1}`, 'primary'));
  if (navigation.length) rows.push(navigation);
  rows.push([button('Меню', 'primary')]);
  return { one_time: false, buttons: rows };
};

export async function handleBotMessage(vkId: string, message: string, dependencies: BotDependencies): Promise<BotReply> {
  const text = message.trim();
  const normalized = text.toLocaleLowerCase('ru-RU');
  const user = await dependencies.users.getOrCreateUser(vkId);
  const isStart = /^(начать|старт|привет|start)$/i.test(text);

  if (isStart || normalized === 'меню') {
    if (!user.groupCode) return showGroups(dependencies, 1, 'Привет! Я Кэш\nПокажу расписание и сообщу об изменениях\n\nВыбери свою группу');
    return { text: `Привет! Я Кэш\nПокажу расписание и сообщу об изменениях\n\nТвоя группа: ${user.groupCode}`, keyboard: mainKeyboard() };
  }
  const page = /^(?:группы)\s+(\d+)$/i.exec(text);
  if (normalized === 'выбрать группу' || page) return showGroups(dependencies, Number(page?.[1] ?? 1), 'Выбери свою группу');

  const groups = await dependencies.listAvailableGroups();
  const selected = groups.find((group) => group.toLocaleLowerCase('ru-RU') === normalized);
  if (selected) {
    const updated = await dependencies.users.setUserGroup(vkId, selected);
    return { text: `Готово! Твоя группа: ${updated.groupCode ?? selected}\nТеперь можно смотреть расписание`, keyboard: mainKeyboard() };
  }
  if (!user.groupCode) return showGroups(dependencies, 1, 'Сначала выбери группу, чтобы посмотреть расписание');
  if (normalized === 'моя группа') return { text: `Твоя группа: ${user.groupCode}\nНужно сменить? Нажми «Выбрать группу»`, keyboard: { one_time: false, buttons: [[button('Выбрать группу', 'primary')], [button('Меню')]] } };
  if (normalized === 'изменения') return {
    text: dependencies.getChanges ? await dependencies.getChanges(user.groupCode) : 'Пока не могу показать изменения\nПопробуй позже',
    keyboard: mainKeyboard(),
  };
  if (normalized === 'настройки' || normalized === 'уведомления') return {
    text: `Уведомления об изменениях ${user.changeNotifications ? 'включены' : 'выключены'}\nЗдесь можно изменить настройку или выбрать другую группу`, keyboard: settingsKeyboard(),
  };
  if (normalized === 'выбрать дату' || normalized === 'ещё даты' || normalized === 'ближайшие даты') {
    const later = normalized === 'ещё даты';
    return { text: 'Выбери дату или напиши её в формате ДД.ММ.ГГГГ', keyboard: dateKeyboard(dependencies, later) };
  }
  const dateText = /^\d{2}\.\d{2}\.\d{4}$/.test(text) ? `дата ${text}` : text;
  const reply = await handleMessage(vkId, dateText, dependencies);
  return { text: reply, keyboard: normalized.startsWith('уведомления ') ? settingsKeyboard() : mainKeyboard() };
}

function dateKeyboard(dependencies: BotDependencies, later: boolean): VkKeyboard {
  const now = dependencies.now?.() ?? new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: dependencies.timeZone ?? 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const value = (type: string) => parts.find((part) => part.type === type)?.value;
  const start = new Date(`${value('year')}-${value('month')}-${value('day')}T00:00:00Z`);
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index + (later ? 7 : 0));
    return `${String(date.getUTCDate()).padStart(2, '0')}.${String(date.getUTCMonth() + 1).padStart(2, '0')}.${date.getUTCFullYear()}`;
  });
  const rows: VkKeyboard['buttons'] = [];
  for (let i = 0; i < dates.length; i += 2) rows.push(dates.slice(i, i + 2).map((date) => button(date)));
  rows.push([button(later ? 'Ближайшие даты' : 'Ещё даты'), button('Меню', 'primary')]);
  return { one_time: false, buttons: rows };
}

async function showGroups(dependencies: BotDependencies, requestedPage: number, prompt: string): Promise<BotReply> {
  const groups = await dependencies.listAvailableGroups();
  if (groups.length === 0) return { text: 'Расписание пока не загрузили\nЗагляни чуть позже', keyboard: mainKeyboard() };
  const total = Math.ceil(groups.length / PAGE_SIZE);
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, total)) : 1;
  return { text: `${prompt}\n\nСтраница ${page} из ${total}\nМожно также написать код группы сообщением`, keyboard: groupKeyboard(groups, page) };
}
