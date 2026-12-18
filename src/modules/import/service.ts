import { createHash, randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import type * as XLSX from 'xlsx';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { Change, ImportIssue, ImportScope, ParsedImport } from '../schedule/model.js';
import { toUtcDate } from '../schedule/calendar.js';
import { PrismaScheduleRepository } from '../schedule/repository.js';
import { diffSchedules } from '../schedule/diff.js';
import { applyDraftEdits, createDraftDocument, resolvedDraftData, validateDraftDocument, type DraftDocument } from './draft.js';
import { parseJson } from './json.js';
import { PrismaImportRepository } from './repository.js';
import { validateParsedImport } from './validate.js';
import { parseXlsx } from './xlsx.js';
import { publishImport as publishImportTransaction } from './publish.js';
import { hashPreviewToken, hashPublication } from './fingerprint.js';

export const MAX_IMPORT_FILE_BYTES = 20 * 1024 * 1024;

export class ImportService {
  private readonly imports: PrismaImportRepository;

  constructor(private readonly prisma: PrismaClient) {
    this.imports = new PrismaImportRepository(prisma);
  }

  async prepareImport(
    bytes: Uint8Array,
    format: 'xlsx' | 'json',
    sourceFileName: string,
    scope: ImportScope,
    options: { workbook?: XLSX.WorkBook; fileHash?: string; archiveSourceFile?: boolean } = {},
  ): Promise<{ draftId: string; issues: ImportIssue[] }> {
    if (bytes.byteLength === 0) throw new Error('Import file is empty.');
    if (bytes.byteLength > MAX_IMPORT_FILE_BYTES) {
      throw new Error(`Import file exceeds the ${MAX_IMPORT_FILE_BYTES / (1024 * 1024)} MiB limit.`);
    }
    const parsed = format === 'xlsx' && options.workbook
      ? await parseXlsx(options.workbook, scope)
      : await parseSource(bytes, format, scope);
    const issues = validateParsedImport(parsed, scope);
    const draftId = randomUUID();
    const itemIds = new Map(parsed.sourceItems.map((item) => [item.location, randomUUID()]));
    const document = createDraftDocument({
      draftId,
      fileHash: options.fileHash ?? createHash('sha256').update(bytes).digest('hex'),
      format,
      scope,
      parsed,
      issues,
      itemIds,
    });
    const archivedBytes = options.archiveSourceFile === false ? null : bytes;
    await this.imports.createDraft(document, basename(sourceFileName).slice(0, 255), archivedBytes);
    await this.imports.saveDraft(document, issues, 0);
    return { draftId, issues };
  }

  async exportDraft(draftId: string): Promise<DraftDocument> {
    return (await this.imports.getDraft(draftId)).document;
  }

  async exportSourceFile(draftId: string): Promise<Uint8Array> {
    const [draft, bytes] = await Promise.all([
      this.imports.getDraft(draftId),
      this.imports.getSourceFile(draftId),
    ]);
    const actualHash = createHash('sha256').update(bytes).digest('hex');
    if (actualHash !== draft.document.fileHash) throw new Error(`Archived source for import ${draftId} does not match its recorded hash.`);
    return bytes;
  }

  async applyDraftEdits(draftId: string, editedDraft: unknown): Promise<{ status: 'DRAFT' | 'READY'; issues: ImportIssue[] }> {
    const stored = await this.imports.getDraft(draftId);
    if (stored.status === 'PUBLISHED' || stored.status === 'REJECTED') {
      throw new Error(`Import ${draftId} is ${stored.status.toLocaleLowerCase('en-US')} and cannot be edited.`);
    }
    const document = applyDraftEdits(stored.document, editedDraft);
    const issues = validateDraftDocument(document);
    const status = await this.imports.saveDraft(document, issues, stored.editVersion);
    return { status, issues };
  }

  async previewImport(draftId: string): Promise<{ baseRevision: string | null; previewToken: string; changes: Change[]; issues: ImportIssue[] }> {
    return this.prisma.$transaction(async (transaction) => {
      const stored = await this.imports.getDraft(draftId, transaction);
      const draftData = resolvedDraftData(stored.document);
      const schedules = new PrismaScheduleRepository(transaction);
      const before: ParsedImport['lessons'] = [];
      for (const area of stored.document.scope.areas) {
        const result = await schedules.getSchedule(area.groupCode, area.date);
        if (result.status === 'loaded') before.push(...result.lessons);
      }
      const changes = diffSchedules(before, draftData.lessons, stored.document.scope);
      const baseRevision = await this.currentBaseToken(stored.document.scope, transaction);
      const publicationHash = hashPublication(
        stored.document.fileHash,
        stored.document.format,
        stored.document.scope,
        draftData.lessons,
      );
      const issues = validateDraftDocument(stored.document);
      for (const change of changes) {
        if (!change.needsReview) continue;
        issues.push(reviewIssue(change));
      }
      return {
        baseRevision,
        previewToken: hashPreviewToken(baseRevision, publicationHash),
        changes,
        issues: deduplicateIssues(issues),
      };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }

  async publishImport(draftId: string, expectedPreviewToken: string): Promise<{ revisionIds: string[]; notificationCount: number }> {
    return publishImportTransaction(this.prisma, draftId, expectedPreviewToken);
  }

  async currentBaseToken(
    scope: ImportScope,
    client: Pick<PrismaClient, 'group' | 'scheduleHead'> = this.prisma,
  ): Promise<string | null> {
    const groups = [...new Set(scope.areas.map((area) => area.groupCode))].sort((a, b) => a.localeCompare(b, 'ru'));
    const groupRows = await client.group.findMany({
      where: { code: { in: groups } },
      select: { id: true, code: true },
    });
    const heads = groupRows.length === 0
      ? []
      : await client.scheduleHead.findMany({
        where: {
          groupId: { in: groupRows.map((group) => group.id) },
          weekStart: toUtcDate(scope.weekStart),
        },
        select: { groupId: true, revisionId: true },
      });
    const headByGroupId = new Map(heads.map((head) => [head.groupId, head.revisionId]));
    const snapshot = groups.map((code) => {
      const group = groupRows.find((row) => row.code === code);
      return [code, group ? headByGroupId.get(group.id) ?? null : null] as const;
    });
    if (snapshot.every(([, revisionId]) => revisionId === null)) return null;
    return createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
  }
}

export function createImportService(prisma: PrismaClient): ImportService {
  return new ImportService(prisma);
}

async function parseSource(bytes: Uint8Array, format: 'xlsx' | 'json', scope: ImportScope): Promise<ParsedImport> {
  return format === 'xlsx' ? parseXlsx(bytes, scope) : parseJson(bytes, scope);
}

function reviewIssue(change: Change): ImportIssue {
  const sourceLocation = change.after?.source.location ?? change.before?.source.location ?? 'changes';
  return {
    sourceLocation,
    code: 'change_needs_review',
    message: `Change ${change.kind} requires an operator review before publication.`,
    blocking: true,
  };
}

function deduplicateIssues(issues: ImportIssue[]): ImportIssue[] {
  const found = new Set<string>();
  return issues.filter((issue) => {
    const key = `${issue.sourceLocation}\u0000${issue.code}`;
    if (found.has(key)) return false;
    found.add(key);
    return true;
  });
}
