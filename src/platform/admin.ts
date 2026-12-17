import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PrismaClient } from '../generated/prisma/client.js';
import { createImportService, MAX_IMPORT_FILE_BYTES } from '../modules/import/service.js';
import { discoverJsonWeekdays, parseJson } from '../modules/import/json.js';
import { discoverXlsxWeekdays, parseXlsx, readXlsxWorkbook } from '../modules/import/xlsx.js';
import { dateForWeekday, formatUtcDate } from '../modules/schedule/calendar.js';
import type { ImportIssue, Lesson } from '../modules/schedule/model.js';
import { PrismaScheduleRepository } from '../modules/schedule/repository.js';
import { ADMIN_PAGE } from './admin-page.js';

type Job = {
  id: string;
  status: 'running' | 'done' | 'failed';
  fileName: string;
  weekStart: string;
  total: number;
  done: number;
  published: number;
  notifications: number;
  currentGroup: string | null;
  startedAt: string;
  finishedAt: string | null;
  problems: Array<{ group: string; message: string }>;
};

const ISSUE_LABELS: Record<string, string> = {
  duplicate_slot: 'две записи на одну пару без номера подгруппы',
  invalid_time: 'некорректный формат времени',
  invalid_lesson_number: 'некорректный номер пары',
  missing_subject: 'не указано название предмета',
  orphan_description: 'описание пары без номера занятия',
  orphan_time: 'время указано без номера занятия',
  orphan_lesson_number: 'номер пары без описания',
  overlapping_number_merges: 'перекрывающиеся объединённые ячейки в номере пары',
  overlapping_time_merges: 'перекрывающиеся объединённые ячейки во времени',
  overlapping_description_merges: 'перекрывающиеся объединённые ячейки в описании',
  covered_number_value: 'лишнее значение внутри объединённого номера пары',
  formula_lesson_number: 'формула в номере пары не поддерживается',
  formula_time: 'формула во времени пары не поддерживается',
  formula_time_unsupported: 'формула во времени пары не поддерживается',
  formula_description: 'формула в описании пары не поддерживается',
  empty_area_unconfirmed: 'пустой день не подтверждён оператором',
  change_needs_review: 'неоднозначное изменение расписания требует проверки',
};

export function registerAdmin(app: FastifyInstance, prisma: PrismaClient, credentials: { username: string; password: string }): void {
  let job: Job | null = null;
  const imports = createImportService(prisma);
  const schedules = new PrismaScheduleRepository(prisma);

  const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
    const auth = request.headers.authorization;
    const expected = Buffer.from(`${credentials.username}:${credentials.password}`);
    let supplied = Buffer.alloc(0);
    if (auth?.startsWith('Basic ')) supplied = Buffer.from(auth.slice(6), 'base64');
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return reply.header('WWW-Authenticate', 'Basic realm="KESH admin", charset="UTF-8"').code(401).send('Требуется вход.');
    }
  };

  app.get('/admin', { onRequest: authenticate }, async (_request, reply) => reply.type('text/html; charset=utf-8').send(ADMIN_PAGE));

  app.get('/admin/api/groups', { onRequest: authenticate }, async () => {
    return prisma.group.findMany({ where: { active: true }, orderBy: { code: 'asc' }, select: { code: true } });
  });

  app.get('/admin/api/weeks', { onRequest: authenticate }, async () => {
    if (!prisma.scheduleHead?.findMany) return [];
    const rows = await prisma.scheduleHead.findMany({
      distinct: ['weekStart'],
      orderBy: { weekStart: 'desc' },
      take: 12,
      select: { weekStart: true },
    });
    return rows.map((row) => formatUtcDate(row.weekStart));
  });

  app.get<{ Querystring: { group?: string; week?: string } }>('/admin/api/schedule', { onRequest: authenticate }, async (request, reply) => {
    const { group, week } = request.query;
    if (!group || !week) return reply.code(400).send({ error: 'Выберите группу и неделю.' });
    try {
      const dates = Array.from({ length: 7 }, (_, index) => dateForWeekday(week, index + 1));
      return Promise.all(dates.map(async (date) => ({ date, ...await schedules.getSchedule(group, date) })));
    } catch { return reply.code(400).send({ error: 'Дата недели должна быть понедельником.' }); }
  });

  app.get('/admin/api/job', { onRequest: authenticate }, async () => job ?? { status: 'idle' });

  app.post<{ Body: { fileName?: string; content?: string; weekStart?: string; showParallelOptions?: boolean; confirmEmptyDays?: boolean } }>(
    '/admin/api/import', { onRequest: authenticate, bodyLimit: 30 * 1024 * 1024 }, async (request, reply) => {
      if (job?.status === 'running') return reply.code(409).send({ error: 'Дождитесь завершения текущей загрузки.' });
      const { fileName, content, weekStart, showParallelOptions, confirmEmptyDays } = request.body ?? {};
      const lowerName = fileName?.toLowerCase() ?? '';
      const isXlsx = lowerName.endsWith('.xlsx');
      const isJson = lowerName.endsWith('.json');
      if (!fileName || (!isXlsx && !isJson) || !content || !weekStart) {
        return reply.code(400).send({ error: 'Выберите файл XLSX или JSON и понедельник недели.' });
      }
      let bytes: Buffer;
      try {
        dateForWeekday(weekStart, 1);
        bytes = Buffer.from(content, 'base64');
        if (!bytes.length || bytes.length > MAX_IMPORT_FILE_BYTES) throw new Error();
      } catch { return reply.code(400).send({ error: 'Проверьте дату и размер файла (до 20 МБ).' }); }
      const current: Job = {
        id: randomUUID(),
        status: 'running',
        fileName,
        weekStart,
        total: 0,
        done: 0,
        published: 0,
        notifications: 0,
        currentGroup: null,
        startedAt: new Date().toISOString(),
        finishedAt: null,
        problems: [],
      };
      job = current;
      void runImport(current, bytes, fileName, weekStart, showParallelOptions === true, confirmEmptyDays === true).catch((error: unknown) => {
        current.status = 'failed';
        current.currentGroup = null;
        current.finishedAt = new Date().toISOString();
        current.problems.push({ group: 'Файл', message: error instanceof Error ? error.message : String(error) });
      });
      return { id: current.id, status: current.status };
    },
  );

  async function runImport(current: Job, bytes: Buffer, fileName: string, weekStart: string, showParallelOptions: boolean, confirmEmptyDays: boolean): Promise<void> {
    const format = fileName.toLowerCase().endsWith('.json') ? 'json' as const : 'xlsx' as const;
    const workbook = format === 'xlsx' ? readXlsxWorkbook(bytes) : undefined;
    const fileHash = createHash('sha256').update(bytes).digest('hex');
    const weekdays = format === 'json' ? discoverJsonWeekdays(bytes) : discoverXlsxWeekdays(workbook!);
    const groups = [...weekdays.keys()].sort((a, b) => a.localeCompare(b, 'ru'));
    if (!groups.length) throw new Error('В файле не найдены группы и дни недели.');
    current.total = groups.length;
    const dates = Array.from({ length: 7 }, (_, index) => dateForWeekday(weekStart, index + 1));
    const scanned = format === 'json'
      ? parseJson(bytes, {
        weekStart, mode: 'partial_dates',
        areas: groups.flatMap((groupCode) => dates.map((date) => ({ groupCode, date }))), confirmedEmptyAreas: [],
      })
      : await parseXlsx(workbook!, {
        weekStart, mode: 'partial_dates',
        areas: groups.flatMap((groupCode) => dates.map((date) => ({ groupCode, date }))), confirmedEmptyAreas: [],
      });

    let archivedSource = false;
    for (const groupCode of groups) {
      current.currentGroup = groupCode;
      try {
        const groupLessons = scanned.lessons.filter((lesson) => lesson.groupCode === groupCode);
        const nonEmpty = new Set(groupLessons.map((lesson) => lesson.date));
        const omittedIssues = (scanned.issueAreas ?? []).filter((area) => area.groupCode === groupCode && !nonEmpty.has(area.date) && area.issue.blocking);
        if (omittedIssues.length) {
          throw new Error(`Нужна проверка: ${omittedIssues.slice(0, 6).map(({ date, issue }) => `${date} (${formatIssue(issue)})`).join('; ')}`);
        }
        const emptyDates = confirmEmptyDays
          ? (weekdays.get(groupCode) ?? []).map((weekday) => dateForWeekday(weekStart, weekday)).filter((date) => !nonEmpty.has(date))
          : [];
        const areas = [...new Set([...nonEmpty, ...emptyDates])].map((date) => ({ groupCode, date }));
        const confirmedEmptyAreas = emptyDates.map((date) => ({ groupCode, date }));
        if (!areas.length) throw new Error('В файле нет распознанных занятий для этой группы.');
        const { draftId } = await imports.prepareImport(
          bytes,
          format,
          fileName,
          { weekStart, mode: 'partial_dates', areas, confirmedEmptyAreas },
          { ...(workbook ? { workbook } : {}), fileHash, archiveSourceFile: !archivedSource },
        );
        archivedSource = true;

        if (showParallelOptions) {
          const draft = await imports.exportDraft(draftId);
          const bySlot = new Map<string, typeof draft.items>();
          for (const item of draft.items) {
            if (item.parsed.length !== 1) continue;
            const lesson = item.parsed[0]!;
            const key = `${lesson.date}:${lesson.number}`;
            const bucket = bySlot.get(key) ?? [];
            bucket.push(item);
            bySlot.set(key, bucket);
          }
          let changed = false;
          for (const items of bySlot.values()) {
            if (items.length < 2 || items.some((item) => item.issues.some((issue) => issue.blocking && issue.code !== 'duplicate_slot'))) continue;
            const lessons = items.map((item) => item.parsed[0]!);
            const labels = buildParallelOptionLabels(lessons);
            if (!labels) continue;
            items.forEach((item, index) => {
              const lesson = item.parsed[0]!;
              item.resolution = {
                kind: 'fix',
                reason: 'Оператор разрешил показать параллельные занятия без назначения подгрупп.',
                lessons: [{ ...lesson, subgroup: { known: true, value: labels[index]! } }],
              };
              changed = true;
            });
          }
          if (changed) await imports.applyDraftEdits(draftId, draft);
        }
        const preview = await imports.previewImport(draftId);
        const blocking = preview.issues.filter((issue) => issue.blocking);
        if (blocking.length) {
          throw new Error(`Нужна проверка: ${blocking.slice(0, 6).map((issue) => formatIssue(issue)).join('; ')}`);
        }
        const published = await imports.publishImport(draftId, preview.previewToken);
        current.published++;
        current.notifications += published.notificationCount;
      } catch (error) {
        current.problems.push({ group: groupCode, message: error instanceof Error ? error.message : String(error) });
      }
      current.done++;
    }
    current.currentGroup = null;
    current.finishedAt = new Date().toISOString();
    current.status = 'done';
  }
}

function buildParallelOptionLabels(lessons: Lesson[]): string[] | null {
  if (lessons.some((lesson) => lesson.subgroup.known)) return null;
  const strategies: Array<(lesson: Lesson) => string> = [
    (lesson) => (lesson.teacher.known && lesson.teacher.value ? lesson.teacher.value : ''),
    (lesson) => lesson.subject.trim(),
    (lesson) => (lesson.room.known && lesson.room.value ? lesson.room.value : ''),
    (lesson) => [
      lesson.teacher.known ? lesson.teacher.value : null,
      lesson.room.known ? lesson.room.value : null,
      lesson.subject.trim(),
    ].filter(Boolean).join(' · '),
  ];
  for (const extract of strategies) {
    const raw = lessons.map((lesson) => extract(lesson).trim());
    if (raw.every(Boolean) && new Set(raw).size === raw.length) {
      return raw.map((value) => `вариант:${value}`);
    }
  }
  return null;
}

function formatIssue(issue: ImportIssue): string {
  const label = ISSUE_LABELS[issue.code] ?? issue.message;
  return issue.sourceLocation ? `${issue.sourceLocation} — ${label}` : label;
}
