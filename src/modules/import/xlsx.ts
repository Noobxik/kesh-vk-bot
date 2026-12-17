import * as XLSX from 'xlsx';
import { dateForWeekday } from '../schedule/calendar.js';
import { importAreaKey, validateImportScope } from './contracts.js';
import type { ImportIssue, ImportScope, Known, Lesson, ParsedImport } from '../schedule/model.js';

type Cell = { v?: unknown; t?: string; f?: string; z?: string };
type Point = { r: number; c: number };
type MergeRange = { s: Point; e: Point };
type Sheet = Record<string, Cell | unknown> & { '!merges'?: MergeRange[]; '!ref'?: string };
type GroupBlock = {
  groupCode: string;
  groupCell: string;
  rowStart: number;
  colStart: number;
  days: Array<{ weekday: number; col: number }>;
};
type ResolvedCell = {
  address: string;
  cell: Cell | undefined;
  ambiguous: boolean;
  range?: MergeRange;
};

const WEEKDAYS = new Map<string, number>([
  ['понедельник', 1],
  ['пн', 1],
  ['вторник', 2],
  ['вт', 2],
  ['среда', 3],
  ['ср', 3],
  ['четверг', 4],
  ['чт', 4],
  ['пятница', 5],
  ['пт', 5],
  ['суббота', 6],
  ['сб', 6],
  ['воскресенье', 7],
  ['вс', 7],
]);

export function readXlsxWorkbook(bytes: Uint8Array): XLSX.WorkBook {
  // SheetJS is used because ExcelJS rejects the source workbook's overlapping merge ranges.
  try {
    return XLSX.read(bytes, { type: 'array', cellDates: false, cellNF: true, cellText: false });
  } catch (error) {
    throw new Error(`Could not read XLSX workbook: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export function discoverXlsxGroups(bytes: Uint8Array): string[] {
  return [...discoverXlsxWeekdays(bytes).keys()].sort((a, b) => a.localeCompare(b, 'ru'));
}

export function discoverXlsxWeekdays(source: Uint8Array | XLSX.WorkBook): Map<string, number[]> {
  const workbook = source instanceof Uint8Array ? readXlsxWorkbook(source) : source;
  const groups = new Map<string, Set<number>>();
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName] as Sheet | undefined;
    if (!sheet) continue;
    const bounds = getBounds(sheet);
    if (!bounds) continue;
    for (const block of findGroupBlocks(sheet, bounds.maxRow, bounds.maxCol, sheet['!merges'] ?? [])) {
      const weekdays = groups.get(block.groupCode) ?? new Set<number>();
      for (const day of block.days) weekdays.add(day.weekday);
      groups.set(block.groupCode, weekdays);
    }
  }
  return new Map([...groups].map(([group, weekdays]) => [group, [...weekdays].sort((a, b) => a - b)]));
}

export async function parseXlsx(source: Uint8Array | XLSX.WorkBook, scope: ImportScope): Promise<ParsedImport> {
  const areaKeys = validateImportScope(scope);
  const workbook = source instanceof Uint8Array ? readXlsxWorkbook(source) : source;

  const lessons: Lesson[] = [];
  const issues: ImportIssue[] = [];
  const issueAreas: NonNullable<ParsedImport['issueAreas']> = [];
  const sourceItems: ParsedImport['sourceItems'] = [];
  let recognizedBlocks = 0;

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName] as Sheet | undefined;
    if (!sheet) continue;
    const bounds = getBounds(sheet);
    if (!bounds) continue;

    const merges = sheet['!merges'] ?? [];
    const mergeIndex = indexMergesByColumn(merges);
    const blocks = findGroupBlocks(sheet, bounds.maxRow, bounds.maxCol, merges);
    recognizedBlocks += blocks.length;
    const headerRows = [...new Set(blocks.map((block) => block.rowStart))].sort((a, b) => a - b);
    const usedCells = new Set<string>();

    for (const block of blocks) {
      const followingHeader = headerRows.find((row) => row > block.rowStart);
      const dataStart = block.rowStart + 2;
      const dataEnd = followingHeader ?? bounds.maxRow + 1;

      for (const day of block.days) {
        let date: string;
        try {
          date = dateForWeekday(scope.weekStart, day.weekday);
        } catch (error) {
          throw new Error(`Invalid import week: ${error instanceof Error ? error.message : String(error)}`);
        }
        if (!areaKeys.has(importAreaKey(block.groupCode, date))) continue;

        const issueStart = issues.length;
        const slotRows = new Set<number>();
        for (let row = dataStart; row < dataEnd; row++) {
          const numberAddress = addressAt(row, day.col);
          const numberCell = getCell(sheet, row, day.col);
          const numberValue = nonEmptyValue(numberCell);
          if (numberValue === undefined) continue;

          const numberResolution = resolveCell(sheet, mergeIndex, row, day.col);
          if (numberResolution.ambiguous) {
            addIssue(issues, numberResolution.address, 'overlapping_number_merges', 'The lesson number is covered by overlapping merged ranges.', true);
            sourceItems.push({ location: location(sheetName, numberAddress), raw: rawFields(numberCell) });
            continue;
          }
          if (numberResolution.address !== numberAddress) {
            const rootValue = nonEmptyValue(numberResolution.cell);
            if (rootValue !== numberValue) {
              addIssue(issues, location(sheetName, numberAddress), 'covered_number_value', 'A non-empty value appears inside a merged number range.', true);
              sourceItems.push({ location: location(sheetName, numberAddress), raw: rawFields(numberCell) });
            }
            continue;
          }

          if (numberCell?.f) {
            addIssue(issues, location(sheetName, numberAddress), 'formula_lesson_number', 'Formula-based lesson numbers are not evaluated during import.', true);
            sourceItems.push({ location: location(sheetName, numberAddress), raw: rawFields(numberCell) });
            continue;
          }

          const parsedNumber = parseLessonNumber(numberValue);
          if (parsedNumber === null) {
            addIssue(issues, location(sheetName, numberAddress), 'invalid_lesson_number', 'Lesson number must be a positive whole number.', true);
            sourceItems.push({ location: location(sheetName, numberAddress), raw: rawFields(numberCell) });
            continue;
          }

          slotRows.add(row);
          const slotEnd = numberResolution.range?.e.r ?? row;
          const time = resolveCell(sheet, mergeIndex, row, day.col + 1);
          const timeLocation = location(sheetName, time.address);
          if (time.address) usedCells.add(time.address);
          usedCells.add(numberAddress);

          if (time.ambiguous) {
            addIssue(issues, timeLocation, 'overlapping_time_merges', 'The lesson time is covered by overlapping merged ranges.', true);
          }

          // A vertically merged number/time can cover parallel descriptions in separate rows.
          // Keep each description as a separate source item, then block on the unresolved subgroup.
          const descriptions = new Map<string, ResolvedCell>();
          let ambiguousDescription: ResolvedCell | undefined;
          for (let descriptionRow = row; descriptionRow <= slotEnd; descriptionRow++) {
            const resolved = resolveCell(sheet, mergeIndex, descriptionRow, day.col + 2);
            if (resolved.ambiguous) {
              ambiguousDescription = resolved;
              continue;
            }
            if (nonEmptyValue(resolved.cell) !== undefined) descriptions.set(resolved.address, resolved);
          }
          if (ambiguousDescription) {
            addIssue(issues, location(sheetName, ambiguousDescription.address), 'overlapping_description_merges', 'The lesson description is covered by overlapping merged ranges.', true);
          }
          if (descriptions.size === 0) {
            const emptyDescription = resolveCell(sheet, mergeIndex, row, day.col + 2);
            descriptions.set(emptyDescription.address, emptyDescription);
          }

          const timeResult = parseTimeCell(time.cell);
          if (timeResult.issue) addIssue(issues, timeLocation, timeResult.issue.code, timeResult.issue.message, true);

          let descriptionIndex = 0;
          for (const [descriptionAddress, description] of descriptions) {
            usedCells.add(descriptionAddress);
            const recordAddress = descriptionIndex === 0 ? numberAddress : descriptionAddress;
            const recordLocation = location(sheetName, recordAddress);
            const descriptionLocation = location(sheetName, descriptionAddress);
            const descriptionResult = parseDescription(description.cell);
            const raw = {
              number: rawFields(numberCell),
              time: rawFields(time.cell),
              description: rawFields(description.cell),
            };
            sourceItems.push({ location: recordLocation, raw });

            if (time.cell?.f) {
              addIssue(issues, recordLocation, 'formula_time', 'Formula-based lesson times are not evaluated during import.', true);
            }
            if (description.cell?.f) {
              addIssue(issues, recordLocation, 'formula_description', 'Formula-based lesson descriptions are not evaluated during import.', true);
            }

            if (!descriptionResult.subject.trim()) {
              addIssue(issues, descriptionLocation, 'missing_subject', 'Lesson description does not contain a subject.', true);
            }

            const duplicateSlot = lessons.some((existing) =>
              existing.groupCode === block.groupCode
              && existing.date === date
              && existing.number === parsedNumber
              && existing.subgroup.known === false,
            );
            if (duplicateSlot) {
              addIssue(issues, recordLocation, 'duplicate_slot', 'The same group and lesson number appears more than once on this date; the source does not identify a subgroup.', true);
            }

            lessons.push({
              groupCode: block.groupCode,
              date,
              number: parsedNumber,
              startTime: timeResult.startTime,
              endTime: timeResult.endTime,
              subject: descriptionResult.subject,
              teacher: descriptionResult.teacher,
              address: descriptionResult.address,
              room: descriptionResult.room,
              subgroup: { known: false },
              note: descriptionResult.note,
              source: { format: 'xlsx', location: recordLocation },
            });
            descriptionIndex++;
          }
        }

        // Keep meaningful cells that could not be attached to a numbered slot visible to the operator.
        for (let row = dataStart; row < dataEnd; row++) {
          for (const [offset, fieldName] of [[0, 'number'], [1, 'time'], [2, 'description']] as const) {
            const col = day.col + offset;
            const cell = getCell(sheet, row, col);
            const value = nonEmptyValue(cell);
            if (value === undefined) continue;
            const resolved = resolveCell(sheet, mergeIndex, row, col);
            const currentAddress = addressAt(row, col);
            if (resolved.address !== currentAddress) {
              const topValue = nonEmptyValue(resolved.cell);
              if (topValue === value) continue;
            }
            if (usedCells.has(resolved.address)) continue;
            if (fieldName === 'number' && slotRows.has(row)) continue;
            const orphanLocation = location(sheetName, currentAddress);
            const issueCode = fieldName === 'number' ? 'orphan_lesson_number' : `orphan_${fieldName}`;
            addIssue(issues, orphanLocation, issueCode, `A non-empty ${fieldName} cell is not attached to a numbered lesson.`, true);
            sourceItems.push({ location: orphanLocation, raw: rawFields(cell) });
            usedCells.add(resolved.address);
          }
        }
        for (const issue of issues.slice(issueStart)) issueAreas.push({ groupCode: block.groupCode, date, issue });
      }
    }
  }

  if (recognizedBlocks === 0) {
    addIssue(issues, '', 'no_schedule_blocks', 'No group and weekday headers were found in the workbook.', true);
  }

  return { lessons, issues, sourceItems, issueAreas };
}

function findGroupBlocks(sheet: Sheet, maxRow: number, maxCol: number, merges: MergeRange[]): GroupBlock[] {
  const blocks: GroupBlock[] = [];
  for (let row = 0; row < maxRow; row++) {
    const candidates: Array<{ col: number; code: string; cell: string }> = [];
    for (let col = 0; col <= maxCol; col++) {
      const value = nonEmptyValue(getCell(sheet, row, col));
      if (typeof value !== 'string' || !value.trim()) continue;
      const firstWeekday = weekdayNumber(nonEmptyValue(getCell(sheet, row + 1, col)));
      if (firstWeekday === null) continue;
      candidates.push({ col, code: value.replace(/\s+/g, ' ').trim(), cell: addressAt(row, col) });
    }

    for (let index = 0; index < candidates.length; index++) {
      const candidate = candidates[index];
      if (!candidate) continue;
      const nextColumn = candidates[index + 1]?.col ?? maxCol + 1;
      const mergeEnd = merges
        .filter((merge) => merge.s.r === row && merge.s.c === candidate.col)
        .reduce((furthest, merge) => Math.max(furthest, merge.e.c + 1), candidate.col);
      const fallbackEnd = candidate.col + 24;
      const endColumn = Math.min(nextColumn, Math.max(mergeEnd, fallbackEnd));
      const days: GroupBlock['days'] = [];
      const seenWeekdays = new Set<number>();
      for (let col = candidate.col; col < endColumn;) {
        const weekday = weekdayNumber(nonEmptyValue(getCell(sheet, row + 1, col)));
        if (weekday === null) {
          col += 1;
          continue;
        }
        if (seenWeekdays.has(weekday)) break;
        seenWeekdays.add(weekday);
        days.push({ weekday, col });
        col += 3;
      }
      if (days.length > 0) {
        blocks.push({
          groupCode: candidate.code,
          groupCell: candidate.cell,
          rowStart: row,
          colStart: candidate.col,
          days,
        });
      }
    }
  }
  return blocks.sort((left, right) => left.rowStart - right.rowStart || left.colStart - right.colStart);
}

function getBounds(sheet: Sheet): { maxRow: number; maxCol: number } | null {
  let maxRow = -1;
  let maxCol = -1;
  for (const address of Object.keys(sheet)) {
    if (address.startsWith('!')) continue;
    const point = XLSX.utils.decode_cell(address);
    maxRow = Math.max(maxRow, point.r);
    maxCol = Math.max(maxCol, point.c);
  }
  for (const merge of sheet['!merges'] ?? []) {
    maxRow = Math.max(maxRow, merge.e.r);
    maxCol = Math.max(maxCol, merge.e.c);
  }
  return maxRow < 0 || maxCol < 0 ? null : { maxRow, maxCol };
}

function indexMergesByColumn(merges: MergeRange[]): Map<number, MergeRange[]> {
  const index = new Map<number, MergeRange[]>();
  for (const merge of merges) {
    for (let col = merge.s.c; col <= merge.e.c; col++) {
      const ranges = index.get(col) ?? [];
      ranges.push(merge);
      index.set(col, ranges);
    }
  }
  return index;
}

function resolveCell(sheet: Sheet, mergeIndex: Map<number, MergeRange[]>, row: number, col: number): ResolvedCell {
  const covering = (mergeIndex.get(col) ?? []).filter((merge) => row >= merge.s.r && row <= merge.e.r);
  const roots = new Map<string, MergeRange>();
  for (const merge of covering) {
    const root = addressAt(merge.s.r, merge.s.c);
    const current = roots.get(root);
    if (!current || rangeArea(merge) > rangeArea(current)) roots.set(root, merge);
  }
  if (roots.size > 1) {
    return { address: addressAt(row, col), cell: getCell(sheet, row, col), ambiguous: true };
  }
  const merge = roots.values().next().value as MergeRange | undefined;
  if (!merge) return { address: addressAt(row, col), cell: getCell(sheet, row, col), ambiguous: false };
  return {
    address: addressAt(merge.s.r, merge.s.c),
    cell: getCell(sheet, merge.s.r, merge.s.c),
    ambiguous: false,
    range: merge,
  };
}

function parseLessonNumber(value: unknown): number | null {
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  const match = /^(?:№\s*)?(\d+)(?:\s*(?:\.|пара))?$/i.exec(text);
  if (!match) return null;
  const number = Number(match[1]);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function parseTimeCell(cell: Cell | undefined): {
  startTime: Known<string>;
  endTime: Known<string>;
  issue?: { code: string; message: string };
} {
  if (cell?.f) {
    return {
      startTime: { known: false },
      endTime: { known: false },
      issue: { code: 'formula_time_unsupported', message: 'Formula-based time cells are not evaluated during import.' },
    };
  }
  const value = nonEmptyValue(cell);
  if (value === undefined) return { startTime: { known: false }, endTime: { known: false } };

  if (typeof value === 'number') {
    const format = String(cell?.z ?? '');
    const containsDate = /(?:y|d|mmm)/i.test(format);
    if (containsDate) {
      return {
        startTime: { known: false },
        endTime: { known: false },
        issue: { code: 'invalid_time', message: 'Excel cell is formatted as a date, not a time-only value.' },
      };
    }
    if (value >= 0 && value < 1) {
      const time = excelFractionToTime(value);
      return { startTime: { known: true, value: time }, endTime: { known: false } };
    }
    return {
      startTime: { known: false },
      endTime: { known: false },
      issue: { code: 'invalid_time', message: 'Numeric time value is not a time-only Excel value.' },
    };
  }

  const text = String(value).trim();
  const match = /^(?:с\s+)?(\d{1,2})[:.](\d{2})(?:\s*(?:-|–|—|до)\s*(\d{1,2})[:.](\d{2}))?$/i.exec(text);
  if (!match) {
    return {
      startTime: { known: false },
      endTime: { known: false },
      issue: { code: 'invalid_time', message: 'Time must use HH:mm or HH:mm–HH:mm format.' },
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

function parseDescription(cell: Cell | undefined): {
  subject: string;
  teacher: Known<string>;
  address: Known<string>;
  room: Known<string>;
  note: Known<string>;
} {
  const value = nonEmptyValue(cell);
  const lines = value === undefined ? [] : String(value).replace(/\r\n?/g, '\n').split('\n');
  return {
    subject: lines[0]?.trim() ?? '',
    teacher: knownLine(lines, 1),
    address: knownLine(lines, 2),
    room: knownLine(lines, 3),
    note: knownRest(lines, 4),
  };
}

function knownLine(lines: string[], index: number): Known<string> {
  if (index >= lines.length) return { known: false };
  const value = lines[index]?.trim() ?? '';
  return { known: true, value: value || null };
}

function knownRest(lines: string[], index: number): Known<string> {
  if (index >= lines.length) return { known: false };
  const value = lines.slice(index).join('\n').trim();
  return { known: true, value: value || null };
}

function excelFractionToTime(value: number): string {
  const totalMinutes = Math.round(value * 24 * 60) % (24 * 60);
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;
}

function formatClock(hour: number, minute: number): string | null {
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function weekdayNumber(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLocaleLowerCase('ru-RU');
  if (!normalized || normalized.length > 40) return null;
  const direct = WEEKDAYS.get(normalized);
  if (direct !== undefined) return direct;
  const firstWord = /^([а-яё]+)(?:[\s,.:;(\-–—/]|$)/iu.exec(normalized)?.[1];
  return firstWord ? WEEKDAYS.get(firstWord) ?? null : null;
}

function getCell(sheet: Sheet, row: number, col: number): Cell | undefined {
  const value = sheet[addressAt(row, col)];
  return value && typeof value === 'object' ? value as Cell : undefined;
}

function nonEmptyValue(cell: Cell | undefined): unknown {
  if (!cell || cell.v === null || cell.v === undefined) return undefined;
  if (typeof cell.v === 'string' && cell.v.trim() === '') return undefined;
  return cell.v;
}

function rawFields(cell: Cell | undefined): unknown {
  if (!cell) return null;
  return { value: cell.v ?? null, type: cell.t ?? null, formula: cell.f ?? null, format: cell.z ?? null };
}

function addressAt(row: number, col: number): string {
  return XLSX.utils.encode_cell({ r: row, c: col });
}

function location(sheetName: string, address: string): string {
  return `${sheetName}!${address}`;
}

function rangeArea(range: MergeRange): number {
  return (range.e.r - range.s.r + 1) * (range.e.c - range.s.c + 1);
}

function addIssue(issues: ImportIssue[], sourceLocation: string, code: string, message: string, blocking: boolean): void {
  issues.push({ sourceLocation, code, message, blocking });
}

