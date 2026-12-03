import { createHash, randomInt } from 'node:crypto';
import { PrismaClient, Prisma } from '../../generated/prisma/client.js';
import { ChangeKind, ImportFormat, ImportMode, ImportStatus } from '../../generated/prisma/enums.js';
import { formatUtcDate, toUtcDate } from '../schedule/calendar.js';
import { diffSchedules } from '../schedule/diff.js';
import type { Change, ImportIssue, ImportScope, Known, Lesson } from '../schedule/model.js';
import { importAreaKey, normalizeGroupCode, validateImportScope } from './contracts.js';
import { resolvedDraftData, validateDraftDocument } from './draft.js';
import { PrismaImportRepository } from './repository.js';
import { hashPreviewToken, hashPublication } from './fingerprint.js';

type LessonRow = {
  id: string;
  revisionId: string;
  date: Date;
  number: number;
  startTime: string | null;
  startTimeKnown: boolean;
  endTime: string | null;
  endTimeKnown: boolean;
  subject: string;
  teacher: string | null;
  teacherKnown: boolean;
  address: string | null;
  addressKnown: boolean;
  room: string | null;
  roomKnown: boolean;
  subgroup: string | null;
  subgroupKnown: boolean;
  note: string | null;
  noteKnown: boolean;
  sourceFormat: 'JSON' | 'XLSX';
  sourceLocation: string;
  sourceRaw: Prisma.JsonValue | null;
};

export async function publishImport(
  prisma: PrismaClient,
  draftId: string,
  expectedPreviewToken: string,
): Promise<{ revisionIds: string[]; notificationCount: number }> {
  const imports = new PrismaImportRepository(prisma);
  return prisma.$transaction(async (transaction) => {
    const lockedDraft = await transaction.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "ScheduleImport"
      WHERE "id" = ${draftId}
      FOR UPDATE
    `;
    if (lockedDraft.length === 0) throw new Error(`Import draft ${draftId} was not found.`);
    const stored = await imports.getDraft(draftId, transaction);
    if (stored.status === 'PUBLISHED') {
      const revisions = await transaction.scheduleRevision.findMany({ where: { importId: draftId }, select: { id: true } });
      return { revisionIds: revisions.map((revision) => revision.id), notificationCount: 0 };
    }
    if (stored.status === 'REJECTED') throw new Error(`Import ${draftId} has been rejected.`);
    const blockingIssues = validateDraftDocument(stored.document).filter((issue) => issue.blocking);
    if (blockingIssues.length > 0) {
      throw new Error(`Import has ${blockingIssues.length} unresolved blocking issue(s); resolve them before publishing.`);
    }
    const scope = stored.document.scope;
    const areaKeys = validateImportScope(scope);
    const parsed = resolvedDraftData(stored.document);
    const publicationHash = hashPublication(
      stored.document.fileHash,
      stored.document.format,
      scope,
      parsed.lessons,
    );
    const itemsBySource = new Map(stored.document.items.map((item) => [item.sourceLocation, item.raw]));
    const areasByGroup = groupAreas(scope);

    const groups = [...areasByGroup.keys()].sort((a, b) => a.localeCompare(b, 'ru'));
    for (const groupCode of groups) {
      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${groupCode}), hashtext(${scope.weekStart}))::text`;
    }

    const duplicate = await findPublishedDuplicate(transaction, stored.document, publicationHash);
    if (duplicate) {
      return { revisionIds: duplicate.revisionIds, notificationCount: 0 };
    }
    const currentToken = await baseTokenInTransaction(transaction, scope);
    if (hashPreviewToken(currentToken, publicationHash) !== expectedPreviewToken) {
      throw new Error('The published schedule or import draft changed since preview. Run preview again before publishing.');
    }

    const revisionIds: string[] = [];
    let notificationCount = 0;
    for (const [requestedGroupCode, areas] of areasByGroup) {
      const group = await transaction.group.upsert({
        where: { code: requestedGroupCode },
        create: { code: requestedGroupCode },
        update: { active: true },
        select: { id: true },
      });
      const weekStart = toUtcDate(scope.weekStart);
      const head = await transaction.scheduleHead.findUnique({
        where: { groupId_weekStart: { groupId: group.id, weekStart } },
        include: { revision: { select: { revision: true } } },
      });
      const oldRevisionId = head?.revisionId ?? null;
      const oldCoverage = oldRevisionId
        ? await transaction.scheduleCoverage.findMany({ where: { revisionId: oldRevisionId } })
        : [];
      const oldLessons = oldRevisionId
        ? await transaction.lesson.findMany({ where: { revisionId: oldRevisionId } }) as LessonRow[]
        : [];
      const areaKeysForGroup = new Set(areas.map((area) => importAreaKey(requestedGroupCode, area.date)));
      const groupLessons = parsed.lessons.filter((lesson) =>
        normalizeGroupCode(lesson.groupCode) === normalizeGroupCode(requestedGroupCode)
        && areaKeys.has(importAreaKey(lesson.groupCode, lesson.date)),
      ).map((lesson) => ({ ...lesson, groupCode: requestedGroupCode }));
      const coveredBefore = new Set(oldCoverage.filter((coverage) => coverage.complete).map((coverage) => formatUtcDate(coverage.date)));
      const beforeForDiff = oldLessons
        .filter((lesson) => coveredBefore.has(formatUtcDate(lesson.date)) && areaKeysForGroup.has(importAreaKey(requestedGroupCode, formatUtcDate(lesson.date))))
        .map((lesson) => toLesson(lesson, requestedGroupCode));
      const changes = diffForGroup(beforeForDiff, groupLessons, scope, requestedGroupCode);
      const reviewChanges = changes.filter((change) => change.needsReview);
      if (reviewChanges.length > 0) {
        throw new Error(`Import contains ${reviewChanges.length} ambiguous schedule change(s) for ${requestedGroupCode}; resolve them before publishing.`);
      }

      const revision = await transaction.scheduleRevision.create({
        data: {
          groupId: group.id,
          weekStart,
          revision: (head?.revision.revision ?? 0) + 1,
          importId: draftId,
          previousRevisionId: oldRevisionId,
        },
        select: { id: true, revision: true },
      });
      revisionIds.push(revision.id);

      const replacingDates = new Set(areas.map((area) => area.date));
      const preservedLessons = oldLessons.filter((lesson) => !replacingDates.has(formatUtcDate(lesson.date)));
      const revisionLessons = [
        ...preservedLessons.map((lesson) => copyLessonInput(lesson, revision.id)),
        ...groupLessons.map((lesson) => newLessonInput(lesson, revision.id, itemsBySource.get(lesson.source.location))),
      ];
      if (revisionLessons.length > 0) await transaction.lesson.createMany({ data: revisionLessons });

      const preservedCoverage = oldCoverage
        .filter((coverage) => !replacingDates.has(formatUtcDate(coverage.date)))
        .map((coverage) => ({
          revisionId: revision.id,
          date: coverage.date,
          complete: coverage.complete,
          confirmedEmpty: coverage.confirmedEmpty,
        }));
      const replacedCoverage = areas.map((area) => ({
        revisionId: revision.id,
        date: toUtcDate(area.date),
        complete: true,
        confirmedEmpty: scope.confirmedEmptyAreas.some((empty) => importAreaKey(empty.groupCode, empty.date) === importAreaKey(requestedGroupCode, area.date)),
      }));
      await transaction.scheduleCoverage.createMany({ data: [...preservedCoverage, ...replacedCoverage] });

      const changeRows: Array<{ id: string; change: Change }> = [];
      for (const change of changes) {
        const row = await transaction.scheduleChange.create({
          data: {
            revisionId: revision.id,
            kind: change.kind === 'added'
              ? ChangeKind.ADDED
              : change.kind === 'removed'
                ? ChangeKind.REMOVED
                : change.kind === 'moved'
                  ? ChangeKind.MOVED
                  : ChangeKind.MODIFIED,
            beforeSnapshot: change.before ? toInputJson(change.before) : Prisma.DbNull,
            afterSnapshot: change.after ? toInputJson(change.after) : Prisma.DbNull,
            changedFields: toInputJson(change.changedFields),
            needsReview: change.needsReview,
          },
          select: { id: true },
        });
        changeRows.push({ id: row.id, change });
      }

      const notifyChanges = changeRows.filter(({ change }) => {
        const dates = [change.before?.date, change.after?.date].filter((date): date is string => date !== undefined);
        return dates.some((date) => coveredBefore.has(date));
      });
      if (notifyChanges.length > 0) {
        const users = await transaction.user.findMany({
          where: { groupId: group.id },
          include: { settings: true },
        });
        for (const user of users) {
          if (!user.settings?.changeNotifications) continue;
          await transaction.notification.create({
            data: {
              userId: user.id,
              revisionId: revision.id,
              idempotencyKey: `${revision.id}:${user.id}`,
              randomId: randomInt(1, 2_147_483_647),
              changeIds: toInputJson(notifyChanges.map((row) => row.id)),
              payload: toInputJson(notifyChanges.map((row) => row.change)),
            },
          });
          notificationCount++;
        }
      }

      await transaction.scheduleHead.upsert({
        where: { groupId_weekStart: { groupId: group.id, weekStart } },
        create: { groupId: group.id, weekStart, revisionId: revision.id },
        update: { revisionId: revision.id },
      });
    }

    await transaction.scheduleImport.update({
      where: { id: draftId },
      data: { status: ImportStatus.PUBLISHED, publishedAt: new Date(), publicationHash },
    });
    await transaction.adminAction.create({
      data: {
        action: 'publish_import',
        importId: draftId,
        metadata: toInputJson({ revisionIds, notificationCount }),
      },
    });
    return { revisionIds, notificationCount };
  }, { maxWait: 10_000, timeout: 60_000 });
}

async function baseTokenInTransaction(transaction: Prisma.TransactionClient, scope: ImportScope): Promise<string | null> {
  const groups = [...new Set(scope.areas.map((area) => area.groupCode))].sort((a, b) => a.localeCompare(b, 'ru'));
  const groupRows = await transaction.group.findMany({ where: { code: { in: groups } }, select: { id: true, code: true } });
  const heads = groupRows.length === 0
    ? []
    : await transaction.scheduleHead.findMany({
      where: { groupId: { in: groupRows.map((group) => group.id) }, weekStart: toUtcDate(scope.weekStart) },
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

async function findPublishedDuplicate(
  transaction: Prisma.TransactionClient,
  document: { fileHash: string; format: 'xlsx' | 'json'; scope: ImportScope },
  publicationHash: string,
): Promise<{ revisionIds: string[] } | null> {
  const candidates = await transaction.scheduleImport.findMany({
    where: {
      fileHash: document.fileHash,
      publicationHash,
      format: document.format === 'xlsx' ? ImportFormat.XLSX : ImportFormat.JSON,
      weekStart: toUtcDate(document.scope.weekStart),
      mode: document.scope.mode === 'full_week' ? ImportMode.FULL_WEEK : ImportMode.PARTIAL_DATES,
      status: ImportStatus.PUBLISHED,
    },
    include: { revisions: { select: { id: true, currentHead: { select: { id: true } } } } },
  });
  const expectedAreas = canonicalAreas(document.scope);
  const match = candidates.find((candidate) => candidate.revisions.length > 0
    && candidate.revisions.every((revision) => revision.currentHead !== null)
    && canonicalAreas({
    ...document.scope,
    areas: candidate.areas as unknown as ImportScope['areas'],
    confirmedEmptyAreas: candidate.confirmedEmptyAreas as unknown as ImportScope['confirmedEmptyAreas'],
    }) === expectedAreas);
  return match ? { revisionIds: match.revisions.map((revision) => revision.id) } : null;
}

function canonicalAreas(scope: ImportScope): string {
  const canonical = (areas: ImportScope['areas']) => [...areas]
    .map((area) => [normalizeGroupCode(area.groupCode), area.date])
    .sort((left, right) => `${left[0]}:${left[1]}`.localeCompare(`${right[0]}:${right[1]}`));
  return JSON.stringify({ areas: canonical(scope.areas), confirmedEmptyAreas: canonical(scope.confirmedEmptyAreas) });
}

function groupAreas(scope: ImportScope): Map<string, ImportScope['areas']> {
  const grouped = new Map<string, ImportScope['areas']>();
  for (const area of scope.areas) {
    const areas = grouped.get(area.groupCode) ?? [];
    areas.push(area);
    grouped.set(area.groupCode, areas);
  }
  return grouped;
}

function diffForGroup(before: Lesson[], after: Lesson[], scope: ImportScope, groupCode: string): Change[] {
  const groupAreasOnly: ImportScope = {
    ...scope,
    areas: scope.areas.filter((area) => normalizeGroupCode(area.groupCode) === normalizeGroupCode(groupCode)),
    confirmedEmptyAreas: scope.confirmedEmptyAreas.filter((area) => normalizeGroupCode(area.groupCode) === normalizeGroupCode(groupCode)),
  };
  return diffSchedules(before, after, groupAreasOnly);
}

function toLesson(row: LessonRow, groupCode: string): Lesson {
  return {
    groupCode,
    date: formatUtcDate(row.date),
    number: row.number,
    startTime: knownValue(row.startTime, row.startTimeKnown),
    endTime: knownValue(row.endTime, row.endTimeKnown),
    subject: row.subject,
    teacher: knownValue(row.teacher, row.teacherKnown),
    address: knownValue(row.address, row.addressKnown),
    room: knownValue(row.room, row.roomKnown),
    subgroup: knownValue(row.subgroup, row.subgroupKnown),
    note: knownValue(row.note, row.noteKnown),
    source: { format: row.sourceFormat.toLowerCase() as 'json' | 'xlsx', location: row.sourceLocation },
  };
}

function newLessonInput(lesson: Lesson, revisionId: string, sourceRaw: unknown): Prisma.LessonCreateManyInput {
  return {
    revisionId,
    date: toUtcDate(lesson.date),
    number: lesson.number,
    startTime: lesson.startTime.known ? lesson.startTime.value : null,
    startTimeKnown: lesson.startTime.known,
    endTime: lesson.endTime.known ? lesson.endTime.value : null,
    endTimeKnown: lesson.endTime.known,
    subject: lesson.subject,
    teacher: lesson.teacher.known ? lesson.teacher.value : null,
    teacherKnown: lesson.teacher.known,
    address: lesson.address.known ? lesson.address.value : null,
    addressKnown: lesson.address.known,
    room: lesson.room.known ? lesson.room.value : null,
    roomKnown: lesson.room.known,
    subgroup: lesson.subgroup.known ? lesson.subgroup.value : null,
    subgroupKnown: lesson.subgroup.known,
    note: lesson.note.known ? lesson.note.value : null,
    noteKnown: lesson.note.known,
    sourceFormat: lesson.source.format === 'xlsx' ? ImportFormat.XLSX : ImportFormat.JSON,
    sourceLocation: lesson.source.location,
    sourceRaw: toInputJson(sourceRaw),
  };
}

function copyLessonInput(row: LessonRow, revisionId: string): Prisma.LessonCreateManyInput {
  return {
    revisionId,
    date: row.date,
    number: row.number,
    startTime: row.startTime,
    startTimeKnown: row.startTimeKnown,
    endTime: row.endTime,
    endTimeKnown: row.endTimeKnown,
    subject: row.subject,
    teacher: row.teacher,
    teacherKnown: row.teacherKnown,
    address: row.address,
    addressKnown: row.addressKnown,
    room: row.room,
    roomKnown: row.roomKnown,
    subgroup: row.subgroup,
    subgroupKnown: row.subgroupKnown,
    note: row.note,
    noteKnown: row.noteKnown,
    sourceFormat: row.sourceFormat === 'XLSX' ? ImportFormat.XLSX : ImportFormat.JSON,
    sourceLocation: row.sourceLocation,
    sourceRaw: row.sourceRaw === null ? Prisma.DbNull : toInputJson(row.sourceRaw),
  };
}

function knownValue(value: string | null, known: boolean): Known<string> {
  return known ? { known: true, value } : { known: false };
}

function toInputJson(value: unknown): Prisma.InputJsonValue {
  const text = JSON.stringify(value);
  if (text === undefined) return Prisma.JsonNull as unknown as Prisma.InputJsonValue;
  const parsed: unknown = JSON.parse(text);
  return parsed === null
    ? Prisma.JsonNull as unknown as Prisma.InputJsonValue
    : parsed as Prisma.InputJsonValue;
}
