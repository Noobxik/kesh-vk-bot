import type { Change, ImportScope, Known, Lesson } from './model.js';
import { importAreaKey, validateImportScope } from '../import/contracts.js';

const FIELDS = [
  'date',
  'number',
  'startTime',
  'endTime',
  'subject',
  'teacher',
  'address',
  'room',
  'subgroup',
  'note',
] as const;

type ComparableField = (typeof FIELDS)[number];

export function diffSchedules(before: Lesson[], after: Lesson[], scope: ImportScope): Change[] {
  const areaKeys = validateImportScope(scope);
  const previous = before.filter((lesson) => areaKeys.has(importAreaKey(lesson.groupCode, lesson.date)));
  const next = after.filter((lesson) => areaKeys.has(importAreaKey(lesson.groupCode, lesson.date)));
  const beforeRemaining = new Set(previous.map((_, index) => index));
  const afterRemaining = new Set(next.map((_, index) => index));
  const beforeReview = new Set<number>();
  const afterReview = new Set<number>();
  const changes: Change[] = [];

  const removePair = (beforeIndex: number, afterIndex: number) => {
    beforeRemaining.delete(beforeIndex);
    afterRemaining.delete(afterIndex);
    const oldLesson = previous[beforeIndex];
    const newLesson = next[afterIndex];
    if (!oldLesson || !newLesson) return;
    const changedFields = changedFieldNames(oldLesson, newLesson);
    if (changedFields.length === 0) return;
    const isMove = changedFields.every((field) => field === 'date' || field === 'number');
    changes.push({
      kind: isMove ? 'moved' : 'modified',
      before: oldLesson,
      after: newLesson,
      changedFields,
      needsReview: hasUnknownRegression(oldLesson, newLesson, changedFields),
    });
  };

  // Pair lessons in the same group/date/number slot before attempting move detection.
  const baseKeys = new Set([
    ...previous.map((lesson) => baseSlotKey(lesson)),
    ...next.map((lesson) => baseSlotKey(lesson)),
  ]);
  for (const key of baseKeys) {
    const oldIndices = [...beforeRemaining].filter((index) => baseSlotKey(previous[index]!) === key);
    const newIndices = [...afterRemaining].filter((index) => baseSlotKey(next[index]!) === key);
    if (oldIndices.length > 1 && newIndices.length > 0) oldIndices.forEach((index) => beforeReview.add(index));
    if (newIndices.length > 1 && oldIndices.length > 0) newIndices.forEach((index) => afterReview.add(index));

    const subgroupKeys = new Set([
      ...oldIndices.map((index) => subgroupKey(previous[index]!)),
      ...newIndices.map((index) => subgroupKey(next[index]!)),
    ]);
    for (const subgroup of subgroupKeys) {
      const oldMatches = oldIndices.filter((index) => subgroupKey(previous[index]!) === subgroup);
      const newMatches = newIndices.filter((index) => subgroupKey(next[index]!) === subgroup);
      if (oldMatches.length === 1 && newMatches.length === 1) {
        removePair(oldMatches[0]!, newMatches[0]!);
      } else if (oldMatches.length > 1 || newMatches.length > 1) {
        oldMatches.forEach((index) => beforeReview.add(index));
        newMatches.forEach((index) => afterReview.add(index));
      }
    }

    const remainingOld = oldIndices.filter((index) => beforeRemaining.has(index));
    const remainingNew = newIndices.filter((index) => afterRemaining.has(index));
    if (remainingOld.length === 1 && remainingNew.length === 1) {
      removePair(remainingOld[0]!, remainingNew[0]!);
    } else if (remainingOld.length > 0 && remainingNew.length > 0) {
      remainingOld.forEach((index) => beforeReview.add(index));
      remainingNew.forEach((index) => afterReview.add(index));
    }
  }

  // A move is accepted only if all non-slot values match and that match is unique on both sides.
  const exactSignatures = new Set([
    ...[...beforeRemaining].map((index) => semanticKey(previous[index]!)),
    ...[...afterRemaining].map((index) => semanticKey(next[index]!)),
  ]);
  for (const signature of exactSignatures) {
    const oldMatches = [...beforeRemaining].filter((index) => semanticKey(previous[index]!) === signature);
    const newMatches = [...afterRemaining].filter((index) => semanticKey(next[index]!) === signature);
    if (oldMatches.length === 1 && newMatches.length === 1) {
      const oldLesson = previous[oldMatches[0]!];
      const newLesson = next[newMatches[0]!];
      if (oldLesson && newLesson && (oldLesson.date !== newLesson.date || oldLesson.number !== newLesson.number)) {
        removePair(oldMatches[0]!, newMatches[0]!);
      }
    } else if (oldMatches.length > 0 && newMatches.length > 0) {
      oldMatches.forEach((index) => beforeReview.add(index));
      newMatches.forEach((index) => afterReview.add(index));
    }
  }

  // Similar records with changed times or fields are not invented as moves; surface them for review.
  const weakSignatures = new Set([
    ...[...beforeRemaining].map((index) => weakSemanticKey(previous[index]!)),
    ...[...afterRemaining].map((index) => weakSemanticKey(next[index]!)),
  ]);
  for (const signature of weakSignatures) {
    const oldMatches = [...beforeRemaining].filter((index) => weakSemanticKey(previous[index]!) === signature);
    const newMatches = [...afterRemaining].filter((index) => weakSemanticKey(next[index]!) === signature);
    if (oldMatches.length > 0 && newMatches.length > 0) {
      oldMatches.forEach((index) => beforeReview.add(index));
      newMatches.forEach((index) => afterReview.add(index));
    }
  }

  for (const index of [...afterRemaining].sort((left, right) => lessonOrder(next[left]!, next[right]!))) {
    const lesson = next[index];
    if (!lesson) continue;
    changes.push({ kind: 'added', before: null, after: lesson, changedFields: [...FIELDS], needsReview: afterReview.has(index) });
  }
  for (const index of [...beforeRemaining].sort((left, right) => lessonOrder(previous[left]!, previous[right]!))) {
    const lesson = previous[index];
    if (!lesson) continue;
    changes.push({ kind: 'removed', before: lesson, after: null, changedFields: [...FIELDS], needsReview: beforeReview.has(index) });
  }
  return changes;
}

function changedFieldNames(before: Lesson, after: Lesson): string[] {
  return FIELDS.filter((field) => !sameValue(before[field], after[field]));
}

function sameValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function hasUnknownRegression(before: Lesson, after: Lesson, fields: string[]): boolean {
  return fields.some((field) => {
    const oldValue = before[field as ComparableField];
    const newValue = after[field as ComparableField];
    return isKnownValue(oldValue) && oldValue.known && isKnownValue(newValue) && !newValue.known;
  });
}

function isKnownValue(value: unknown): value is Known<string> {
  return typeof value === 'object' && value !== null && 'known' in value;
}

function baseSlotKey(lesson: Lesson): string {
  return JSON.stringify([lesson.groupCode, lesson.date, lesson.number]);
}

function subgroupKey(lesson: Lesson): string {
  if (!lesson.subgroup.known) return 'unknown';
  return `known:${lesson.subgroup.value?.trim().toLocaleLowerCase('ru-RU') ?? ''}`;
}

function semanticKey(lesson: Lesson): string {
  return JSON.stringify([
    lesson.groupCode,
    lesson.startTime,
    lesson.endTime,
    lesson.subject.trim(),
    lesson.teacher,
    lesson.address,
    lesson.room,
    lesson.subgroup,
    lesson.note,
  ]);
}

function weakSemanticKey(lesson: Lesson): string {
  return JSON.stringify([
    lesson.groupCode,
    lesson.subject.trim(),
    lesson.teacher,
    lesson.address,
    lesson.room,
    lesson.subgroup,
    lesson.note,
  ]);
}

function lessonOrder(left: Lesson, right: Lesson): number {
  return left.date.localeCompare(right.date)
    || left.number - right.number
    || left.groupCode.localeCompare(right.groupCode, 'ru')
    || left.source.location.localeCompare(right.source.location);
}
