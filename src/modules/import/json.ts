import { dateForWeekday } from '../schedule/calendar.js';
import type { ImportIssue, ImportScope, Known, Lesson, ParsedImport } from '../schedule/model.js';
import { importAreaKey, normalizeGroupCode, sameUnresolvedSlot, validateImportScope } from './contracts.js';

const WEEKDAYS = new Map<string, number>([
  ['понедельник', 1],
  ['вторник', 2],
  ['среда', 3],
  ['четверг', 4],
  ['пятница', 5],
  ['суббота', 6],
  ['воскресенье', 7],
]);

type JsonRecord = Record<string, unknown>;

export function discoverJsonWeekdays(bytes: Uint8Array): Map<string, number[]> {
  const sourceText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const document = JSON.parse(sourceText) as unknown;
  const result = new Map<string, number[]>();
  if (!isRecord(document)) return result;
  const groupCode = typeof document.group === 'string' ? document.group.trim() : '';
  if (!groupCode || !isRecord(document.days)) return result;
  const weekdays: number[] = [];
  for (const dayName of Object.keys(document.days)) {
    const weekday = WEEKDAYS.get(dayName.trim().toLocaleLowerCase('ru-RU').replaceAll('ё', 'е'));
    if (weekday !== undefined && !weekdays.includes(weekday)) weekdays.push(weekday);
  }
  weekdays.sort((a, b) => a - b);
  if (weekdays.length) result.set(groupCode, weekdays);
  return result;
}

export function parseJson(bytes: Uint8Array, scope: ImportScope): ParsedImport {
  const areaKeys = validateImportScope(scope);
  let sourceText: string;
  try {
    sourceText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (error) {
    throw new Error(`JSON is not valid UTF-8: ${error instanceof Error ? error.message : String(error)}`);
  }

  let document: unknown;
  try {
    document = JSON.parse(sourceText) as unknown;
  } catch (error) {
    throw new Error(`Invalid JSON: ${formatJsonError(error, sourceText)}`);
  }

  const lessons: Lesson[] = [];
  const issues: ImportIssue[] = [];
  const sourceItems: ParsedImport['sourceItems'] = [];
  if (!isRecord(document)) {
    addIssue(issues, '$', 'invalid_document', 'JSON root must be an object.', true);
    return { lessons, issues, sourceItems: [{ location: '$', raw: document }] };
  }

  const rawDays = document.days;
  const rawGroup = document.group;
  const sourceGroup = typeof rawGroup === 'string' ? rawGroup.trim() : '';
  if (!sourceGroup) addIssue(issues, 'group', 'missing_group', 'JSON must contain a non-empty group code.', true);
  if (!isRecord(rawDays)) {
    addIssue(issues, 'days', 'invalid_days', 'JSON days must be an object keyed by Russian weekday names.', true);
    return { lessons, issues, sourceItems: [{ location: 'days', raw: rawDays ?? null }] };
  }

  const scopedGroups = new Map<string, string>();
  for (const area of scope.areas) scopedGroups.set(normalizeGroupCode(area.groupCode), area.groupCode);
  const normalizedSourceGroup = normalizeGroupCode(sourceGroup);
  const groupCode = scopedGroups.get(normalizedSourceGroup);
  const groupMatchesScope = groupCode !== undefined;
  if (sourceGroup && !groupMatchesScope) {
    addIssue(issues, 'group', 'group_outside_scope', 'The JSON group is not included in the declared import scope.', true);
  }

  for (const [dayName, rawEntries] of Object.entries(rawDays)) {
    const weekday = WEEKDAYS.get(dayName.trim().toLocaleLowerCase('ru-RU').replaceAll('ё', 'е'));
    if (weekday === undefined) {
      if (Array.isArray(rawEntries)) {
        rawEntries.forEach((raw, index) => {
          const sourceLocation = `days.${dayName}[${index}]`;
          sourceItems.push({ location: sourceLocation, raw });
          addIssue(issues, sourceLocation, 'unknown_weekday', 'Weekday key is not a recognized Russian day name.', true);
        });
      } else {
        const sourceLocation = `days.${dayName}`;
        sourceItems.push({ location: sourceLocation, raw: rawEntries });
        addIssue(issues, sourceLocation, 'unknown_weekday', 'Weekday key is not a recognized Russian day name.', true);
      }
      continue;
    }
    if (!Array.isArray(rawEntries)) {
      const sourceLocation = `days.${dayName}`;
      sourceItems.push({ location: sourceLocation, raw: rawEntries });
      addIssue(issues, sourceLocation, 'invalid_day_entries', 'Weekday value must be an array of schedule entries.', true);
      continue;
    }

    const date = dateForWeekday(scope.weekStart, weekday);
    const inScope = groupCode !== undefined && areaKeys.has(importAreaKey(groupCode, date));
    if (!inScope && groupMatchesScope) continue;

    rawEntries.forEach((raw, index) => {
      const sourceLocation = `days.${dayName}[${index}]`;
      sourceItems.push({ location: sourceLocation, raw });
      if (!groupCode) {
        return;
      }
      if (!inScope) {
        addIssue(issues, sourceLocation, 'group_outside_scope', 'The JSON group is not included in the declared import scope.', true);
        return;
      }
      if (!isRecord(raw)) {
        addIssue(issues, sourceLocation, 'invalid_row', 'Schedule entry must be an object.', true);
        return;
      }

      const number = parseLessonNumber(raw.number);
      if (number === null) {
        addIssue(issues, sourceLocation, 'invalid_lesson_number', 'Lesson number must be a positive whole number.', true);
      }
      const subject = typeof raw.subject === 'string' ? raw.subject.trim() : '';
      const suspiciousSubject = /^\d+(?:[.,:]\d+)?$/.test(subject);
      if (!subject) {
        addIssue(issues, sourceLocation, 'missing_subject', 'Schedule entry must contain a subject.', true);
      } else if (suspiciousSubject) {
        addIssue(issues, sourceLocation, 'suspicious_subject', 'Subject contains only a number and may be a shifted lesson number.', true);
      } else if (typeof raw.subject !== 'string') {
        addIssue(issues, sourceLocation, 'invalid_subject', 'Subject must be text.', true);
      }

      if (number === null || !subject || suspiciousSubject || typeof raw.subject !== 'string') return;

      const parsedTime = parseTime(raw.time);
      if (parsedTime.issue) {
        addIssue(issues, sourceLocation, parsedTime.issue.code, parsedTime.issue.message, true);
      }
      const teacher = parseOptionalText(raw, 'teacher', sourceLocation, issues);
      const address = parseOptionalText(raw, 'address', sourceLocation, issues);
      const room = parseOptionalText(raw, 'room', sourceLocation, issues);
      const subgroup = parseOptionalText(raw, 'subgroup', sourceLocation, issues);
      const note = parseOptionalText(raw, 'note', sourceLocation, issues);
      const lesson: Lesson = {
        groupCode,
        date,
        number,
        startTime: parsedTime.startTime,
        endTime: parsedTime.endTime,
        subject,
        teacher,
        address,
        room,
        subgroup,
        note,
        source: { format: 'json', location: sourceLocation },
      };

      const duplicate = lessons.some((existing) => sameUnresolvedSlot(existing, lesson));
      if (duplicate) {
        addIssue(issues, sourceLocation, 'duplicate_slot', 'The same group and lesson number appears more than once without distinct subgroup identifiers.', true);
      }
      lessons.push(lesson);
    });
  }

  return { lessons, issues, sourceItems };
}

function parseLessonNumber(value: unknown): number | null {
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function parseTime(value: unknown): {
  startTime: Known<string>;
  endTime: Known<string>;
  issue?: { code: string; message: string };
} {
  if (value === null || value === undefined || value === '') {
    return { startTime: { known: false }, endTime: { known: false } };
  }
  if (typeof value !== 'string') {
    return {
      startTime: { known: false },
      endTime: { known: false },
      issue: { code: 'invalid_time', message: 'Time must be text in HH:mm or HH:mm–HH:mm format.' },
    };
  }

  const text = value.trim();
  const match = /^(\d{1,2}):(\d{2})(?:\s*(?:-|–|—|до)\s*(\d{1,2}):(\d{2}))?$/i.exec(text);
  if (!match) {
    return {
      startTime: { known: false },
      endTime: { known: false },
      issue: { code: 'invalid_time', message: 'Time must use HH:mm or HH:mm–HH:mm format; source text was kept for review.' },
    };
  }
  const start = formatClock(Number(match[1]), Number(match[2]));
  const end = match[3] === undefined ? null : formatClock(Number(match[3]), Number(match[4]));
  if (start === null || (match[3] !== undefined && end === null)) {
    return {
      startTime: { known: false },
      endTime: { known: false },
      issue: { code: 'invalid_time', message: 'Time is outside the valid 00:00–23:59 range.' },
    };
  }
  return {
    startTime: { known: true, value: start },
    endTime: end === null ? { known: false } : { known: true, value: end },
  };
}

function parseOptionalText(
  record: JsonRecord,
  field: string,
  sourceLocation: string,
  issues: ImportIssue[],
): Known<string> {
  if (!Object.hasOwn(record, field) || record[field] === null || record[field] === undefined) {
    return { known: false };
  }
  if (typeof record[field] !== 'string') {
    addIssue(issues, sourceLocation, 'invalid_field_type', `${field} must be text or null.`, true);
    return { known: false };
  }
  const value = record[field].trim();
  return { known: true, value: value || null };
}

function formatClock(hour: number, minute: number): string | null {
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function addIssue(issues: ImportIssue[], sourceLocation: string, code: string, message: string, blocking: boolean): void {
  issues.push({ sourceLocation, code, message, blocking });
}

function formatJsonError(error: unknown, sourceText: string): string {
  const message = error instanceof Error ? error.message : String(error);
  const position = /position\s+(\d+)/i.exec(message)?.[1];
  if (!position) return message;
  const offset = Math.min(Number(position), sourceText.length);
  const prefix = sourceText.slice(0, offset);
  const line = prefix.split('\n').length;
  const column = offset - prefix.lastIndexOf('\n');
  return `${message} (line ${line}, column ${column})`;
}
