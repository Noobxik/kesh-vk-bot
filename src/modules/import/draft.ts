import type { ImportIssue, ImportScope, Known, Lesson, ParsedImport } from '../schedule/model.js';
import { importAreaKey, validateImportScope } from './contracts.js';
import { validateParsedImport } from './validate.js';

export type DraftResolution =
  | { kind: 'fix'; lessons: Lesson[]; reason?: string }
  | { kind: 'exclude'; reason: string };

export type DraftItem = {
  id: string;
  sourceLocation: string;
  raw: unknown;
  parsed: Lesson[];
  issues: ImportIssue[];
  resolution?: DraftResolution;
};

export type DraftDocument = {
  draftId: string;
  fileHash: string;
  format: 'xlsx' | 'json';
  editVersion: number;
  scope: ImportScope;
  globalIssues: ImportIssue[];
  items: DraftItem[];
};

export function createDraftDocument(input: {
  draftId: string;
  fileHash: string;
  format: 'xlsx' | 'json';
  scope: ImportScope;
  parsed: ParsedImport;
  issues: ImportIssue[];
  itemIds?: Map<string, string>;
}): DraftDocument {
  const issueMap = new Map<string, ImportIssue[]>();
  const sourceLocations = new Set(input.parsed.sourceItems.map((item) => item.location));
  for (const issue of input.issues) {
    if (!sourceLocations.has(issue.sourceLocation)) continue;
    const current = issueMap.get(issue.sourceLocation) ?? [];
    current.push(issue);
    issueMap.set(issue.sourceLocation, current);
  }

  const seenLocations = new Set<string>();
  const items = input.parsed.sourceItems.map((sourceItem, index): DraftItem => {
    if (seenLocations.has(sourceItem.location)) {
      throw new Error(`Duplicate source location in import: ${sourceItem.location}`);
    }
    seenLocations.add(sourceItem.location);
    return {
      id: input.itemIds?.get(sourceItem.location) ?? `${input.draftId}:${index + 1}`,
      sourceLocation: sourceItem.location,
      raw: sourceItem.raw,
      parsed: input.parsed.lessons.filter((lesson) => lesson.source.location === sourceItem.location),
      issues: issueMap.get(sourceItem.location) ?? [],
    };
  });
  const globalIssues = input.issues.filter((issue) => !sourceLocations.has(issue.sourceLocation));
  return {
    draftId: input.draftId,
    fileHash: input.fileHash,
    format: input.format,
    editVersion: 0,
    scope: structuredClone(input.scope),
    globalIssues,
    items,
  };
}

export function applyDraftEdits(original: DraftDocument, edited: unknown): DraftDocument {
  if (!isRecord(edited)) throw new Error('Edited draft must be an object.');
  if (edited.draftId !== original.draftId) throw new Error('Draft ID is immutable.');
  if (edited.fileHash !== original.fileHash || edited.format !== original.format) {
    throw new Error('Draft source metadata is immutable.');
  }
  if (edited.editVersion !== original.editVersion) {
    throw new Error('Draft edit version is stale. Export the latest draft before applying edits.');
  }
  if (!deepEqual(edited.scope, original.scope)) throw new Error('Import scope is immutable.');
  if (!deepEqual(edited.globalIssues, original.globalIssues)) throw new Error('Global issues are immutable.');
  if (!Array.isArray(edited.items) || edited.items.length !== original.items.length) {
    throw new Error('Source item set cannot change.');
  }

  const editedById = new Map<string, Record<string, unknown>>();
  for (const item of edited.items) {
    if (!isRecord(item) || typeof item.id !== 'string' || editedById.has(item.id)) {
      throw new Error('Source item set cannot change.');
    }
    editedById.set(item.id, item);
  }

  return {
    ...original,
    items: original.items.map((sourceItem) => {
      const changed = editedById.get(sourceItem.id);
      if (!changed || changed.sourceLocation !== sourceItem.sourceLocation) {
        throw new Error('Source item set cannot change.');
      }
      if (!deepEqual(changed.raw, sourceItem.raw)) throw new Error(`Raw source is immutable: ${sourceItem.sourceLocation}`);
      if (!deepEqual(changed.parsed, sourceItem.parsed)) throw new Error(`Parsed source is immutable: ${sourceItem.sourceLocation}`);
      if (!deepEqual(changed.issues, sourceItem.issues)) throw new Error(`Draft issues are immutable: ${sourceItem.sourceLocation}`);
      const resolution = parseResolution(changed.resolution, original, sourceItem);
      return resolution === undefined
        ? { ...sourceItem }
        : { ...sourceItem, resolution };
    }),
  };
}

export function validateDraftDocument(draft: DraftDocument): ImportIssue[] {
  const lessons: Lesson[] = [];
  const issues = [...draft.globalIssues];
  const sourceItems: ParsedImport['sourceItems'] = [];
  for (const item of draft.items) {
    sourceItems.push({ location: item.sourceLocation, raw: item.raw });
    const resolution = item.resolution;
    if (resolution?.kind === 'exclude') continue;
    if (resolution?.kind === 'fix') {
      lessons.push(...resolution.lessons);
      continue;
    }
    lessons.push(...item.parsed);
    issues.push(...item.issues);
  }
  return validateParsedImport({ lessons, issues, sourceItems }, draft.scope);
}

export function resolvedDraftData(draft: DraftDocument): ParsedImport {
  const lessons: Lesson[] = [];
  const issues = [...draft.globalIssues];
  const sourceItems: ParsedImport['sourceItems'] = [];
  for (const item of draft.items) {
    sourceItems.push({ location: item.sourceLocation, raw: item.raw });
    if (item.resolution?.kind === 'exclude') continue;
    if (item.resolution?.kind === 'fix') {
      lessons.push(...item.resolution.lessons);
      continue;
    }
    lessons.push(...item.parsed);
    issues.push(...item.issues);
  }
  return { lessons, issues, sourceItems };
}

function parseResolution(value: unknown, draft: DraftDocument, item: DraftItem): DraftResolution | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isRecord(value) || (value.kind !== 'fix' && value.kind !== 'exclude')) {
    throw new Error(`Invalid resolution for ${item.sourceLocation}.`);
  }
  const reason = typeof value.reason === 'string' ? value.reason.trim() : '';
  if (value.kind === 'exclude') {
    if (!reason) throw new Error(`An exclusion reason is required for ${item.sourceLocation}.`);
    return { kind: 'exclude', reason };
  }
  if (!Array.isArray(value.lessons) || value.lessons.length === 0) {
    throw new Error(`A fix must contain at least one corrected lesson for ${item.sourceLocation}.`);
  }
  const lessons = value.lessons.map((lesson) => normalizeResolvedLesson(lesson, draft, item));
  return reason ? { kind: 'fix', lessons, reason } : { kind: 'fix', lessons };
}

function normalizeResolvedLesson(value: unknown, draft: DraftDocument, item: DraftItem): Lesson {
  if (!isRecord(value)) throw new Error(`Corrected lesson for ${item.sourceLocation} must be an object.`);
  if (typeof value.groupCode !== 'string' || typeof value.date !== 'string' || !Number.isSafeInteger(value.number) || Number(value.number) < 1) {
    throw new Error(`Corrected lesson for ${item.sourceLocation} has an invalid group, date, or number.`);
  }
  const areaKey = importAreaKey(value.groupCode, value.date);
  const scopeKeys = validateImportScope(draft.scope);
  if (!scopeKeys.has(areaKey)) throw new Error(`Corrected lesson for ${item.sourceLocation} is outside the import scope.`);
  const subject = typeof value.subject === 'string' ? value.subject.trim() : '';
  if (!subject || /^\d+(?:[.,:]\d+)?$/.test(subject)) {
    throw new Error(`Corrected lesson for ${item.sourceLocation} needs a descriptive subject.`);
  }

  return {
    groupCode: value.groupCode,
    date: value.date,
    number: Number(value.number),
    startTime: parseKnownText(value.startTime, item.sourceLocation, 'startTime'),
    endTime: parseKnownText(value.endTime, item.sourceLocation, 'endTime'),
    subject,
    teacher: parseKnownText(value.teacher, item.sourceLocation, 'teacher'),
    address: parseKnownText(value.address, item.sourceLocation, 'address'),
    room: parseKnownText(value.room, item.sourceLocation, 'room'),
    subgroup: parseKnownText(value.subgroup, item.sourceLocation, 'subgroup'),
    note: parseKnownText(value.note, item.sourceLocation, 'note'),
    source: { format: draft.format, location: item.sourceLocation },
  };
}

function parseKnownText(value: unknown, sourceLocation: string, field: string): Known<string> {
  if (!isRecord(value) || typeof value.known !== 'boolean') {
    throw new Error(`Corrected ${field} for ${sourceLocation} must declare whether it is known.`);
  }
  if (!value.known) return { known: false };
  if (value.value !== null && typeof value.value !== 'string') {
    throw new Error(`Corrected ${field} for ${sourceLocation} must be text or null.`);
  }
  const text = typeof value.value === 'string' ? value.value.trim() : null;
  if ((field === 'startTime' || field === 'endTime') && text !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) {
    throw new Error(`Corrected ${field} for ${sourceLocation} must use HH:mm.`);
  }
  return { known: true, value: text };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deepEqual(left: unknown, right: unknown): boolean {
  return canonicalJson(left) === canonicalJson(right);
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (isRecord(value)) {
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}
