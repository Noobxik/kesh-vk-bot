import type { Known, ScheduleResult } from './model.js';

export function formatSchedule(
  result: ScheduleResult,
  context: { groupCode?: string; date?: string } = {},
): string {
  const firstLesson = result.lessons[0];
  const groupCode = context.groupCode ?? firstLesson?.groupCode;
  const date = context.date ?? firstLesson?.date;
  const header = [date ? formatDate(date) : '', groupCode ? `группа ${groupCode}` : '']
    .filter(Boolean)
    .join(' · ');
  if (result.status === 'not_loaded') {
    return `${header ? `${header}\n` : ''}Расписание пока не загружено`;
  }
  if (result.lessons.length === 0) {
    return `${header ? `${header}\n` : ''}Занятий нет`;
  }

  const lines = header ? [header] : [];
  const addresses = [...new Set(result.lessons.map((lesson) => knownText(lesson.address)).filter((value): value is string => Boolean(value)))];
  const sharedAddress = addresses.length === 1 && result.lessons.every((lesson) => knownText(lesson.address) === addresses[0]);
  for (const lesson of result.lessons) {
    const time = knownText(lesson.startTime);
    const end = knownText(lesson.endTime);
    const timeText = time ? ` · ${time}${end ? `–${end}` : ''}` : '';
    lines.push('', `${lesson.number} пара${timeText}`, lesson.subject);
    const teacher = knownText(lesson.teacher);
    const room = knownText(lesson.room);
    const details = [teacher, room ? formatRoom(room) : null].filter(Boolean);
    if (details.length) lines.push(details.join(' · '));
    if (!sharedAddress) addKnownLine(lines, 'Адрес', lesson.address);
    if (lesson.subgroup.known && lesson.subgroup.value?.startsWith('вариант:')) {
      lines.push('Вариант занятия');
    } else {
      addKnownLine(lines, 'Подгруппа', lesson.subgroup);
    }
    addKnownLine(lines, 'Примечание', lesson.note);
  }
  if (sharedAddress) lines.push('', `Адрес: ${addresses[0]}`);

  let text = lines.join('\n');
  if (text.length > 3_500) {
    text = `${text.slice(0, 3_400).trimEnd()}\n… Остальные занятия недели не поместились в одно сообщение.`;
  }
  return text;
}

export function formatDate(date: string): string {
  const value = new Date(`${date}T12:00:00.000Z`);
  const formatted = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(value);
  const cleaned = formatted.replace(/\s+г\.$/u, '');
  return cleaned.charAt(0).toLocaleUpperCase('ru-RU') + cleaned.slice(1);
}

function addKnownLine(lines: string[], label: string, value: Known<string>): void {
  if (!value.known || !value.value) return;
  lines.push(`${label}: ${value.value}`);
}

function formatRoom(room: string): string {
  const number = /^(\d+[\p{L}\d-]*)(?:,\s*.+)?$/u.exec(room.trim());
  if (number) return `каб ${number[1]}`;
  const parts = room.split(',').map((part) => part.trim());
  if (parts.length === 2 && parts[0] && parts[0] === parts[1]) return parts[0];
  return room;
}

function knownText(value: Known<string>): string | null {
  return value.known ? value.value : null;
}
