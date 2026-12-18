import type { Change, Known, Lesson } from '../schedule/model.js';

const FIELD_LABELS: Record<string, string> = {
  date: 'Дата',
  number: 'Номер занятия',
  startTime: 'Начало',
  endTime: 'Окончание',
  subject: 'Предмет',
  teacher: 'Преподаватель',
  address: 'Адрес',
  room: 'Кабинет',
  subgroup: 'Подгруппа',
  note: 'Примечание',
};

const MAX_MESSAGE_LENGTH = 3_500;

export function renderChanges(changes: Change[]): string {
  if (changes.length === 0) return 'Расписание обновлено. Изменений для вашей группы нет.';
  const first = changes.find((change) => change.after || change.before);
  const groupCode = (first?.after ?? first?.before)?.groupCode ?? 'ваша группа';
  const lines = [`Изменения расписания. Группа ${groupCode}`];

  for (const change of changes) {
    const lesson = change.after ?? change.before;
    if (!lesson) continue;
    lines.push('', `${formatDate(lesson.date)} · ${lesson.number}-е занятие`);
    if (change.kind === 'added') {
      lines.push(`Добавлено: ${formatLesson(change.after!)}`);
      continue;
    }
    if (change.kind === 'removed') {
      lines.push(`Отменено: ${formatLesson(change.before!)}`);
      continue;
    }

    for (const field of change.changedFields) {
      const label = FIELD_LABELS[field];
      if (!label) continue;
      const before = change.before ? formatFieldValue(field, change.before) : '—';
      const after = change.after ? formatFieldValue(field, change.after) : '—';
      lines.push(`${label}: ${before} → ${after}`);
    }
  }

  let result = lines.join('\n');
  if (result.length > MAX_MESSAGE_LENGTH) {
    const remainder = changes.length - Math.max(1, Math.floor((MAX_MESSAGE_LENGTH - 120) / 120));
    result = `${result.slice(0, MAX_MESSAGE_LENGTH - 100).trimEnd()}\n… Остальные изменения можно посмотреть командой «неделя».`;
    if (remainder > 0) result = `${result}\nИзменений всего: ${changes.length}.`;
  }
  return result;
}

function formatLesson(lesson: Lesson): string {
  const time = lesson.startTime.known && lesson.startTime.value ? `${lesson.startTime.value} — ` : '';
  return `${time}${lesson.subject}`;
}

function formatFieldValue(field: string, lesson: Lesson): string {
  if (field === 'date') return formatDate(lesson.date);
  if (field === 'number') return `${lesson.number}-е`;
  if (field === 'subject') return lesson.subject;
  const value = lesson[field as 'startTime' | 'endTime' | 'teacher' | 'address' | 'room' | 'subgroup' | 'note'];
  return formatKnown(value as Known<string>);
}

function formatKnown(value: Known<string>): string {
  if (!value.known) return 'не удалось определить';
  return value.value ?? 'не указано';
}

function formatDate(date: string): string {
  const value = new Date(`${date}T12:00:00.000Z`);
  const formatted = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(value);
  return formatted.charAt(0).toLocaleUpperCase('ru-RU') + formatted.slice(1);
}

