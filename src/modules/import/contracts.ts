import { dateForWeekday, weekStartForDate } from '../schedule/calendar.js';
import type { ImportScope, Lesson } from '../schedule/model.js';

export function validateImportScope(scope: ImportScope): Set<string> {
  try {
    dateForWeekday(scope.weekStart, 1);
  } catch (error) {
    throw new Error(`Invalid import week: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (scope.mode !== 'full_week' && scope.mode !== 'partial_dates') {
    throw new Error('Import scope mode must be full_week or partial_dates.');
  }
  if (!Array.isArray(scope.areas) || scope.areas.length === 0) {
    throw new Error('Import scope must contain at least one explicit group and date.');
  }
  if (!Array.isArray(scope.confirmedEmptyAreas)) {
    throw new Error('Import scope confirmedEmptyAreas must be a list.');
  }

  const keys = new Set<string>();
  const datesByGroup = new Map<string, { label: string; dates: Set<string> }>();
  const groupLabels = new Map<string, string>();
  for (const area of scope.areas) {
    if (!area || typeof area.groupCode !== 'string' || !area.groupCode.trim()) {
      throw new Error('Import scope contains an empty group code.');
    }
    if (area.groupCode !== area.groupCode.trim()) throw new Error('Import scope group codes cannot have leading or trailing whitespace.');
    if (weekStartForDate(area.date) !== scope.weekStart) {
      throw new Error(`Import area date ${area.date} is outside week ${scope.weekStart}.`);
    }
    const normalizedGroup = normalizeGroupCode(area.groupCode);
    const previousLabel = groupLabels.get(normalizedGroup);
    if (previousLabel !== undefined && previousLabel !== area.groupCode) {
      throw new Error(`Import scope repeats group ${previousLabel} with different letter casing.`);
    }
    groupLabels.set(normalizedGroup, area.groupCode);
    const key = importAreaKey(area.groupCode, area.date);
    if (keys.has(key)) throw new Error(`Import scope contains duplicate area ${area.groupCode} ${area.date}.`);
    keys.add(key);
    const group = datesByGroup.get(normalizedGroup) ?? { label: area.groupCode, dates: new Set<string>() };
    group.dates.add(area.date);
    datesByGroup.set(normalizedGroup, group);
  }

  const emptyKeys = new Set<string>();
  for (const area of scope.confirmedEmptyAreas) {
    if (!area || typeof area.groupCode !== 'string' || !area.groupCode.trim()) {
      throw new Error('Import scope contains an empty confirmed group code.');
    }
    const key = importAreaKey(area.groupCode, area.date);
    if (!keys.has(key)) {
      throw new Error(`Confirmed empty area ${area.groupCode} ${area.date} is outside the import scope.`);
    }
    if (emptyKeys.has(key)) {
      throw new Error(`Import scope contains duplicate empty confirmation ${area.groupCode} ${area.date}.`);
    }
    emptyKeys.add(key);
  }

  if (scope.mode === 'full_week') {
    for (const group of datesByGroup.values()) {
      for (let weekday = 1; weekday <= 7; weekday++) {
        const expected = dateForWeekday(scope.weekStart, weekday);
        if (!group.dates.has(expected)) {
          throw new Error(`Full-week scope for ${group.label} is missing ${expected}.`);
        }
      }
    }
  }
  return keys;
}

export function importAreaKey(groupCode: string, date: string): string {
  return `${normalizeGroupCode(groupCode)}\u0000${date}`;
}

export function normalizeGroupCode(groupCode: string): string {
  return groupCode.trim().toLocaleLowerCase('ru-RU');
}

export function sameUnresolvedSlot(left: Lesson, right: Lesson): boolean {
  if (left.groupCode !== right.groupCode || left.date !== right.date || left.number !== right.number) return false;
  if (!left.subgroup.known || !right.subgroup.known) return true;
  const leftSubgroup = left.subgroup.value?.trim().toLocaleLowerCase('ru-RU') ?? '';
  const rightSubgroup = right.subgroup.value?.trim().toLocaleLowerCase('ru-RU') ?? '';
  return !leftSubgroup || !rightSubgroup || leftSubgroup === rightSubgroup;
}
