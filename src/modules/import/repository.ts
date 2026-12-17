import { PrismaClient, Prisma } from '../../generated/prisma/client.js';
import { ImportFormat, ImportMode, ImportStatus } from '../../generated/prisma/enums.js';
import { formatUtcDate, toUtcDate } from '../schedule/calendar.js';
import type { ImportIssue, ImportScope, Lesson } from '../schedule/model.js';
import type { DraftDocument, DraftResolution } from './draft.js';

export type StoredDraft = {
  document: DraftDocument;
  status: 'DRAFT' | 'READY' | 'PUBLISHED' | 'REJECTED';
  editVersion: number;
  sourceFileName: string;
  baseRevisionIds: Record<string, string | null>;
};

export class PrismaImportRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createDraft(document: DraftDocument, sourceFileName: string, sourceFile: Uint8Array | null): Promise<Record<string, string | null>> {
    const groups = [...new Set(document.scope.areas.map((area) => area.groupCode))];
    const groupRows = await this.prisma.group.findMany({
      where: { code: { in: groups } },
      select: { id: true, code: true },
    });
    const groupIds = groupRows.map((group) => group.id);
    const heads = groupIds.length === 0
      ? []
      : await this.prisma.scheduleHead.findMany({
        where: { groupId: { in: groupIds }, weekStart: toUtcDate(document.scope.weekStart) },
        select: { groupId: true, revisionId: true },
      });
    const headByGroupId = new Map(heads.map((head) => [head.groupId, head.revisionId]));
    const baseRevisionIds = Object.fromEntries(groups.map((code) => {
      const group = groupRows.find((row) => row.code === code);
      return [code, group ? headByGroupId.get(group.id) ?? null : null];
    }));

    await this.prisma.scheduleImport.create({
      data: {
        id: document.draftId,
        fileHash: document.fileHash,
        sourceFile: sourceFile ? new Uint8Array(sourceFile) : null,
        sourceFileName,
        format: document.format === 'xlsx' ? ImportFormat.XLSX : ImportFormat.JSON,
        weekStart: toUtcDate(document.scope.weekStart),
        mode: document.scope.mode === 'full_week' ? ImportMode.FULL_WEEK : ImportMode.PARTIAL_DATES,
        areas: toInputJson(document.scope.areas),
        confirmedEmptyAreas: toInputJson(document.scope.confirmedEmptyAreas),
        issues: toInputJson(document.globalIssues),
        baseRevisionIds: toInputJson(baseRevisionIds),
        items: {
          create: document.items.map((item, ordinal) => ({
            id: item.id,
            ordinal,
            sourceLocation: item.sourceLocation,
            sourceRaw: toInputJson(item.raw),
            parsed: toInputJson(item.parsed),
            issues: toInputJson(item.issues),
          })),
        },
      },
    });
    return baseRevisionIds;
  }

  async getDraft(
    draftId: string,
    client: Pick<PrismaClient, 'scheduleImport'> = this.prisma,
  ): Promise<StoredDraft> {
    const record = await client.scheduleImport.findUnique({
      where: { id: draftId },
      select: {
        id: true,
        fileHash: true,
        sourceFileName: true,
        format: true,
        weekStart: true,
        mode: true,
        areas: true,
        confirmedEmptyAreas: true,
        issues: true,
        baseRevisionIds: true,
        status: true,
        editVersion: true,
        items: {
          orderBy: { ordinal: 'asc' },
          select: { id: true, ordinal: true, sourceLocation: true, sourceRaw: true, parsed: true, issues: true, resolution: true },
        },
      },
    });
    if (!record) throw new Error(`Import draft ${draftId} was not found.`);
    const scope: ImportScope = {
      weekStart: formatUtcDate(record.weekStart),
      mode: record.mode === ImportMode.FULL_WEEK ? 'full_week' : 'partial_dates',
      areas: record.areas as unknown as ImportScope['areas'],
      confirmedEmptyAreas: record.confirmedEmptyAreas as unknown as ImportScope['confirmedEmptyAreas'],
    };
    const document: DraftDocument = {
      draftId: record.id,
      fileHash: record.fileHash,
      format: record.format === ImportFormat.XLSX ? 'xlsx' : 'json',
      editVersion: record.editVersion,
      scope,
      globalIssues: record.issues as unknown as ImportIssue[],
      items: record.items.map((item) => {
        const resolution = item.resolution as unknown as DraftResolution | null;
        return {
          id: item.id,
          sourceLocation: item.sourceLocation,
          raw: item.sourceRaw,
          parsed: (item.parsed ?? []) as unknown as Lesson[],
          issues: item.issues as unknown as ImportIssue[],
          ...(resolution ? { resolution } : {}),
        };
      }),
    };
    const baseRevisionIds = (record.baseRevisionIds ?? {}) as Record<string, string | null>;
    return {
      document,
      status: record.status,
      editVersion: record.editVersion,
      sourceFileName: record.sourceFileName,
      baseRevisionIds,
    };
  }

  async getSourceFile(draftId: string): Promise<Uint8Array> {
    const record = await this.prisma.scheduleImport.findUnique({
      where: { id: draftId },
      select: { sourceFile: true, fileHash: true },
    });
    if (!record) throw new Error(`Import draft ${draftId} was not found.`);
    if (record.sourceFile) return new Uint8Array(record.sourceFile);
    const sibling = await this.prisma.scheduleImport.findFirst({
      where: { fileHash: record.fileHash, sourceFile: { not: null } },
      select: { sourceFile: true },
    });
    if (!sibling?.sourceFile) throw new Error(`The source file for import ${draftId} is not archived.`);
    return new Uint8Array(sibling.sourceFile);
  }

  async saveDraft(document: DraftDocument, issues: ImportIssue[], expectedEditVersion: number): Promise<'DRAFT' | 'READY'> {
    const status = issues.some((issue) => issue.blocking) ? ImportStatus.DRAFT : ImportStatus.READY;
    await this.prisma.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<Array<{ status: ImportStatus; editVersion: number }>>`
        SELECT "status", "editVersion"
        FROM "ScheduleImport"
        WHERE "id" = ${document.draftId}
        FOR UPDATE
      `;
      const currentStatus = rows[0]?.status;
      if (!currentStatus) throw new Error(`Import draft ${document.draftId} was not found.`);
      if (currentStatus === ImportStatus.PUBLISHED || currentStatus === ImportStatus.REJECTED) {
        throw new Error(`Import ${document.draftId} is ${currentStatus.toLocaleLowerCase('en-US')} and cannot be edited.`);
      }
      if (rows[0]?.editVersion !== expectedEditVersion) {
        throw new Error(`Import draft ${document.draftId} changed since it was opened. Export it again before applying edits.`);
      }
      for (const item of document.items) {
        await transaction.importItem.update({
          where: { id: item.id },
          data: {
            resolution: item.resolution ? toInputJson(item.resolution) : Prisma.DbNull,
            resolvedAt: item.resolution ? new Date() : null,
          },
        });
      }
      await transaction.scheduleImport.update({
        where: { id: document.draftId },
        data: {
          status,
          issues: toInputJson(document.globalIssues),
          editVersion: { increment: 1 },
        },
      });
    });
    return status;
  }
}

function toInputJson(value: unknown): Prisma.InputJsonValue {
  const text = JSON.stringify(value);
  if (text === undefined) return Prisma.JsonNull as unknown as Prisma.InputJsonValue;
  const parsed: unknown = JSON.parse(text);
  return parsed === null
    ? Prisma.JsonNull as unknown as Prisma.InputJsonValue
    : parsed as Prisma.InputJsonValue;
}
