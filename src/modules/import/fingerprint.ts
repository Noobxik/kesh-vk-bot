import { createHash } from 'node:crypto';
import type { ImportScope, Lesson } from '../schedule/model.js';
import { normalizeGroupCode } from './contracts.js';

export function hashPublication(
  fileHash: string,
  format: 'xlsx' | 'json',
  scope: ImportScope,
  lessons: Lesson[],
): string {
  const canonicalLessons = lessons.map((lesson) => ({
    groupCode: normalizeGroupCode(lesson.groupCode),
    date: lesson.date,
    number: lesson.number,
    startTime: lesson.startTime,
    endTime: lesson.endTime,
    subject: lesson.subject,
    teacher: lesson.teacher,
    address: lesson.address,
    room: lesson.room,
    subgroup: lesson.subgroup,
    note: lesson.note,
    source: lesson.source,
  })).sort((left, right) => canonicalJson(left).localeCompare(canonicalJson(right), 'ru'));

  return createHash('sha256').update(canonicalJson({
    fileHash,
    format,
    weekStart: scope.weekStart,
    mode: scope.mode,
    areas: canonicalAreas(scope.areas),
    confirmedEmptyAreas: canonicalAreas(scope.confirmedEmptyAreas),
    lessons: canonicalLessons,
  })).digest('hex');
}

export function hashPreviewToken(scheduleRevision: string | null, publicationHash: string): string {
  return createHash('sha256').update(JSON.stringify({ scheduleRevision, publicationHash })).digest('hex');
}

function canonicalAreas(areas: ImportScope['areas']): Array<[string, string]> {
  return areas
    .map((area) => [normalizeGroupCode(area.groupCode), area.date] as [string, string])
    .sort((left, right) => `${left[0]}:${left[1]}`.localeCompare(`${right[0]}:${right[1]}`, 'ru'));
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (isRecord(value)) {
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
