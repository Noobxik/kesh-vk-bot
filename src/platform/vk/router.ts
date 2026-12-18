import { findRoute, formatRoomTitle } from '../../modules/navigation/pathfinder.js';
import type { UserProfile } from '../../modules/users/service.js';
import type { ScheduleResult } from '../../modules/schedule/model.js';
import { dateForWeekday, toUtcDate, weekStartForDate } from '../../modules/schedule/calendar.js';
import { formatDate, formatSchedule } from '../../modules/schedule/format.js';

export type UserMessageService = {
  getOrCreateUser(vkId: string): Promise<UserProfile>;
  setUserGroup(vkId: string, groupCode: string): Promise<UserProfile>;
  setChangeNotifications?(vkId: string, enabled: boolean): Promise<void>;
};

export type RouterDependencies = {
  users: UserMessageService;
  listAvailableGroups: () => Promise<string[]>;
  getSchedule?: (groupCode: string, date: string) => Promise<ScheduleResult>;
  timeZone?: string;
  publicBaseUrl?: string;
  now?: () => Date;
};

export async function handleMessage(
  vkId: string,
  message: string,
  dependencies: RouterDependencies,
): Promise<string> {
  const text = message.trim();
  if (!text) {
    return 'Напишите «начать», чтобы зарегистрироваться и выбрать учебную группу.';
  }

  const user = await dependencies.users.getOrCreateUser(vkId);
  const normalizedText = text.toLocaleLowerCase('ru-RU');

  if (/^(?:начать|старт|привет|start)$/i.test(normalizedText)) {
    if (user.groupCode) {
      return `Вы зарегистрированы. Ваша группа: ${user.groupCode}. Уведомления об изменениях ${notificationStatus(user.changeNotifications)}. Напишите «моя группа» или «группа <код>», чтобы сменить её.`;
    }
    return groupPrompt(await dependencies.listAvailableGroups());
  }

  if (normalizedText === 'моя группа') {
    return user.groupCode
      ? `Ваша группа: ${user.groupCode}.`
      : groupPrompt(await dependencies.listAvailableGroups());
  }

  if (/^(?:помощь|команды|help)$/i.test(normalizedText)) return helpText();

  const mapBase = (dependencies.publicBaseUrl ?? 'https://cash.nubuko.ru').replace(/\/+$/, '');
  if (/^(?:карта|навигация|схема|маршрут)$/i.test(normalizedText)) {
    return `Интерактивная карта колледжа:\n${mapBase}/map\n\nНапиши «каб 204» или отсканируй QR-код у лестницы на этаже`;
  }
  const roomQuery = text.match(/^(?:каб\.?|кабинет|где|как\s+пройти|найти)\s+(.+)$/iu)?.[1]?.trim();
  if (roomQuery) {
    const route = findRoute('entrance-main', roomQuery);
    if (!route) {
      return `Кабинет «${roomQuery}» не найден на схеме\nПосмотреть карту: ${mapBase}/map`;
    }
    const steps = route.steps.map((step, index) => `${index + 1}. ${step.text}`).join('\n');
    return `${formatRoomTitle(route.toRoom)} (${route.toRoom.floor} этаж)\nКарта: ${mapBase}/map?to=${encodeURIComponent(route.toRoom.code)}\n\n${steps}`;
  }

  if (/^(?:настройки|уведомления)$/i.test(normalizedText)) {
    return `Уведомления об изменениях ${notificationStatus(user.changeNotifications)}. Напишите «уведомления вкл» или «уведомления выкл».`;
  }
  if (/^(?:выбрать дату|другая дата)$/i.test(normalizedText)) {
    return 'Напишите «дата YYYY-MM-DD» или «дата ДД.ММ.ГГГГ».';
  }
  const notificationChoice = normalizedText.match(/^уведомления\s+(?:вкл|включить|выкл|выключить)$/i)?.[0];
  if (notificationChoice) {
    if (!user.groupCode) return groupPrompt(await dependencies.listAvailableGroups());
    if (!dependencies.users.setChangeNotifications) return 'Настройки уведомлений сейчас недоступны';
    const enabled = /(?:вкл|включить)$/i.test(notificationChoice);
    await dependencies.users.setChangeNotifications(vkId, enabled);
    return `Уведомления об изменениях ${notificationStatus(enabled)}`;
  }

  const groupCommand = text.match(/^(?:группа|group)\s+(.+)$/i)?.[1]?.trim();
  if (groupCommand || user.groupCode === null) {
    const groups = await dependencies.listAvailableGroups();
    const requestedGroup = groupCommand ?? text;
    const selectedGroup = groups.find(
      (code) => code.toLocaleLowerCase('ru-RU') === requestedGroup.toLocaleLowerCase('ru-RU'),
    );
    if (!selectedGroup) {
      if (!groupCommand) return groupPrompt(groups);
      return `Группа «${requestedGroup}» не найдена.\n${groupPrompt(groups)}`;
    }

    const updated = await dependencies.users.setUserGroup(vkId, selectedGroup);
    return `Группа ${updated.groupCode ?? selectedGroup} выбрана. Уведомления об изменениях ${notificationStatus(updated.changeNotifications)}.`;
  }

  const scheduleDate = dateCommandDate(normalizedText, dependencies);
  if (scheduleDate) {
    if (!scheduleDate.date) return 'Не удалось распознать дату\nИспользуй формат YYYY-MM-DD или ДД.ММ.ГГГГ';
    if (!user.groupCode) return groupPrompt(await dependencies.listAvailableGroups());
    if (!dependencies.getSchedule) return 'Расписание сейчас недоступно\nПопробуй позже';
    const result = await dependencies.getSchedule(user.groupCode, scheduleDate.date);
    return formatSchedule(result, { groupCode: user.groupCode, date: scheduleDate.date });
  }

  if (/^(?:неделя|следующая неделя|расписание\s+на\s+неделю)$/i.test(normalizedText)) {
    if (!user.groupCode) return groupPrompt(await dependencies.listAvailableGroups());
    if (!dependencies.getSchedule) return 'Расписание сейчас недоступно\nПопробуй позже';
    let weekStart = weekStartForDate(todayInTimeZone(dependencies.now?.() ?? new Date(), dependencies.timeZone ?? 'Europe/Moscow'));
    if (normalizedText === 'следующая неделя') {
      const next = toUtcDate(weekStart);
      next.setUTCDate(next.getUTCDate() + 7);
      weekStart = next.toISOString().slice(0, 10);
    }
    const days = await Promise.all(Array.from({ length: 7 }, async (_, index) => {
      const date = dateForWeekday(weekStart, index + 1);
      const result = await dependencies.getSchedule!(user.groupCode!, date);
      return formatSchedule(result, { groupCode: user.groupCode!, date });
    }));
    const text = days.join('\n\n');
    return text.length <= 3_500 ? text : `${text.slice(0, 3_400).trimEnd()}\n… Продолжение расписания можно посмотреть по отдельной дате.`;
  }

  return `Ваша группа: ${user.groupCode}. ${helpText()}`;
}

function groupPrompt(groups: string[]): string {
  if (groups.length === 0) {
    return 'Список учебных групп пока пуст. Ответственный должен сначала загрузить расписание.';
  }
  return `Выберите учебную группу, отправив «группа <код>». Доступные группы: ${groups.join(', ')}.`;
}

function notificationStatus(enabled: boolean): string {
  return enabled ? 'включены' : 'выключены';
}

function helpText(): string {
  return 'Команды: «сегодня», «завтра», «неделя», «дата YYYY-MM-DD», «моя группа», «группа <код>», «настройки».';
}

function dateCommandDate(
  text: string,
  dependencies: RouterDependencies,
): { date: string } | null {
  const timezone = dependencies.timeZone ?? 'Europe/Moscow';
  const now = dependencies.now?.() ?? new Date();
  if (/^расписание\s+на\s+неделю$/i.test(text)) return null;
  if (/^(?:сегодня|today)$/i.test(text)) return { date: todayInTimeZone(now, timezone) };
  if (/^(?:завтра|tomorrow)$/i.test(text)) {
    const today = new Date(`${todayInTimeZone(now, timezone)}T00:00:00.000Z`);
    today.setUTCDate(today.getUTCDate() + 1);
    return { date: today.toISOString().slice(0, 10) };
  }
  const input = text.match(/^(?:дата|расписание)\s+(.+)$/i)?.[1]?.trim();
  if (!input) return null;
  let date = input;
  const localized = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(input);
  if (localized) date = `${localized[3]}-${localized[2]}-${localized[1]}`;
  try {
    return { date: toUtcDate(date).toISOString().slice(0, 10) };
  } catch {
    return { date: '' };
  }
}

function todayInTimeZone(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  const year = part('year');
  const month = part('month');
  const day = part('day');
  if (!year || !month || !day) throw new Error(`Could not determine date in time zone ${timeZone}.`);
  return `${year}-${month}-${day}`;
}


