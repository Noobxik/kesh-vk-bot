import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import * as XLSX from 'xlsx';
import { expect, it } from 'vitest';
import { createPrismaClient } from '../../src/db/prisma.js';
import { registerAdmin } from '../../src/platform/admin.js';
import { PrismaScheduleRepository } from '../../src/modules/schedule/repository.js';

const databaseUrl = process.env.TEST_DATABASE_URL;

it.skipIf(!databaseUrl)('admin_upload_replaces_changed_day_and_confirms_a_fully_cancelled_day', async () => {
  const prisma = createPrismaClient(databaseUrl!);
  const app = Fastify();
  registerAdmin(app, prisma, { username: 'admin', password: 'test-password' });
  const authorization = `Basic ${Buffer.from('admin:test-password').toString('base64')}`;
  const groupCode = `TEST-${randomUUID().slice(0, 8)}`;
  const date = '2026-12-03';
  const makeFile = (lessons: Array<{ number: number; time: string; subject: string; teacher: string; room: string }>) => {
    const sheet = XLSX.utils.aoa_to_sheet([[null, null, groupCode], [null, null, 'Четверг']]);
    for (const [index, lesson] of lessons.entries()) {
      const row = index + 3;
      sheet[`C${row}`] = { t: 'n', v: lesson.number };
      sheet[`D${row}`] = { t: 's', v: lesson.time };
      sheet[`E${row}`] = { t: 's', v: `${lesson.subject}\n${lesson.teacher}\nКорпус А\n${lesson.room}` };
    }
    sheet['!ref'] = `C1:E${Math.max(2, lessons.length + 2)}`;
    sheet['!merges'] = [XLSX.utils.decode_range('C1:E1')];
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Schedule');
    return XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }).toString('base64');
  };
  async function upload(content: string, confirmEmptyDays = false, expectProblem = false) {
    const response = await app.inject({ method: 'POST', url: '/admin/api/import', headers: { authorization }, payload: { fileName: 'schedule.xlsx', content, weekStart: '2026-11-30', confirmEmptyDays } });
    expect(response.statusCode).toBe(200);
    let result: { status: string; problems: unknown[]; done: number };
    do {
      await new Promise((resolve) => setTimeout(resolve, 50));
      result = (await app.inject({ url: '/admin/api/job', headers: { authorization } })).json();
    } while (result.status === 'running');
    expect(result).toMatchObject({ status: 'done', done: 1 });
    expect(result.problems).toHaveLength(expectProblem ? 1 : 0);
  }
  const initial = [
    { number: 1, time: '09:00-10:30', subject: 'Алгебра', teacher: 'Иванова', room: '20' },
    { number: 2, time: '10:40-12:10', subject: 'История', teacher: 'Петров', room: '21' },
  ];
  const updated = [{ ...initial[0]!, teacher: 'Сидорова', time: '09:00-10:00', room: '25' }];
  try {
    await upload(makeFile(initial));
    const group = await prisma.group.findUniqueOrThrow({ where: { code: groupCode } });
    await prisma.user.create({ data: { vkId: BigInt('6' + Date.now()), groupId: group.id, settings: { create: { changeNotifications: true } } } });
    await upload(makeFile(updated));
    expect((await new PrismaScheduleRepository(prisma).getSchedule(groupCode, date)).lessons).toHaveLength(1);
    expect(await prisma.notification.count({ where: { revision: { groupId: group.id } } })).toBe(1);
    await upload(makeFile(updated));
    expect(await prisma.notification.count({ where: { revision: { groupId: group.id } } })).toBe(1);
    const damagedBook = XLSX.read(Buffer.from(makeFile(updated), 'base64'), { type: 'buffer' });
    const damaged = damagedBook.Sheets['Schedule']!;
    damaged.F2 = { t: 's', v: 'Пятница' };
    damaged.F3 = { t: 's', v: 'ошибка' };
    damaged.G3 = { t: 's', v: '09:00-10:30' };
    damaged.H3 = { t: 's', v: 'Биология\nОрлова\nКорпус А\n22' };
    damaged['!ref'] = 'C1:H3';
    damaged['!merges'] = [XLSX.utils.decode_range('C1:H1')];
    const badFile = XLSX.write(damagedBook, { type: 'buffer', bookType: 'xlsx' }).toString('base64');
    await upload(badFile, false, true);
    expect((await new PrismaScheduleRepository(prisma).getSchedule(groupCode, date)).lessons).toHaveLength(1);
    expect(await prisma.notification.count({ where: { revision: { groupId: group.id } } })).toBe(1);
    await upload(makeFile([]), false, true);
    expect((await new PrismaScheduleRepository(prisma).getSchedule(groupCode, date)).lessons).toHaveLength(1);
    expect(await prisma.notification.count({ where: { revision: { groupId: group.id } } })).toBe(1);
    await upload(makeFile([]), true);
    expect(await new PrismaScheduleRepository(prisma).getSchedule(groupCode, date)).toMatchObject({ status: 'loaded', lessons: [] });
    expect(await prisma.notification.count({ where: { revision: { groupId: group.id } } })).toBe(2);
  } finally {
    await app.close();
    await prisma.$disconnect();
  }
}, 40_000);
