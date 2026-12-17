import type { PrismaClient } from '../../generated/prisma/client.js';
import { formatUtcDate, toUtcDate, weekStartForDate } from './calendar.js';
import type { Change, Known, Lesson, ScheduleResult } from './model.js';
import { renderChanges } from '../notifications/renderer.js';

export class PrismaScheduleRepository {
  constructor(private readonly prisma: Pick<PrismaClient, 'group' | 'scheduleHead' | 'scheduleCoverage' | 'lesson' | 'scheduleRevision'>) {}

  async getRecentChangeItems(groupCode: string): Promise<Array<Change & { publishedAt: string }>> {
    const revisions = await this.prisma.scheduleRevision.findMany({
      where: { group: { code: groupCode }, previousRevisionId: { not: null } },
      orderBy: { publishedAt: 'desc' },
      take: 10,
      select: {
        publishedAt: true,
        previousRevision: { select: { coverage: { where: { complete: true }, select: { date: true } } } },
        changes: { orderBy: { id: 'asc' }, select: { kind: true, beforeSnapshot: true, afterSnapshot: true, changedFields: true, needsReview: true } },
      },
    });
    const changes: Array<Change & { publishedAt: string }> = [];
    for (const revision of revisions) {
      const covered = new Set((revision.previousRevision?.coverage ?? []).map((row) => formatUtcDate(row.date)));
      for (const row of revision.changes) {
        const before = row.beforeSnapshot as unknown as Lesson | null;
        const after = row.afterSnapshot as unknown as Lesson | null;
        if (![before?.date, after?.date].some((date) => date !== undefined && covered.has(date))) continue;
        changes.push({
          kind: row.kind.toLowerCase() as Change['kind'],
          before,
          after,
          changedFields: Array.isArray(row.changedFields) ? row.changedFields as string[] : [],
          needsReview: row.needsReview,
          publishedAt: revision.publishedAt ? revision.publishedAt.toISOString() : '',
        });
        if (changes.length >= 12) break;
      }
      if (changes.length >= 12) break;
    }
    return changes;
  }

  async getRecentChanges(groupCode: string): Promise<string> {
    const changes = await this.getRecentChangeItems(groupCode);
    return changes.length ? renderChanges(changes) : `Для группы ${groupCode} пока нет изменений расписания`;
  }

  async getSchedule(groupCode: string, date: string): Promise<ScheduleResult> {
    const calendarDate = toUtcDate(date);
    const weekStart = toUtcDate(weekStartForDate(date));
    const group = await this.prisma.group.findUnique({
      where: { code: groupCode },
      select: { id: true },
    });
    if (!group) return { status: 'not_loaded', lessons: [] };

    const head = await this.prisma.scheduleHead.findUnique({
      where: { groupId_weekStart: { groupId: group.id, weekStart } },
      select: { revisionId: true },
    });
    if (!head) return { status: 'not_loaded', lessons: [] };

    const coverage = await this.prisma.scheduleCoverage.findUnique({
      where: { revisionId_date: { revisionId: head.revisionId, date: calendarDate } },
      select: { complete: true },
    });
    if (!coverage?.complete) return { status: 'not_loaded', lessons: [] };

    const rows = await this.prisma.lesson.findMany({
      where: { revisionId: head.revisionId, date: calendarDate },
      orderBy: [{ number: 'asc' }, { startTime: 'asc' }, { subgroup: 'asc' }],
    });

    return {
      status: 'loaded',
      lessons: rows.map((row) => ({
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
        source: {
          format: row.sourceFormat.toLowerCase() as 'xlsx' | 'json',
          location: row.sourceLocation,
        },
      } satisfies Lesson)),
    };
  }
}

function knownValue(value: string | null, isKnown: boolean): Known<string> {
  return isKnown ? { known: true, value } : { known: false };
}
