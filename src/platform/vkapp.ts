import { createHmac, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { PrismaClient } from '../generated/prisma/client.js';
import { dateForWeekday, formatUtcDate, weekStartForDate } from '../modules/schedule/calendar.js';
import { PrismaScheduleRepository } from '../modules/schedule/repository.js';
import { PrismaUserRepository } from '../modules/users/prisma-repository.js';
import { createUserService } from '../modules/users/service.js';
import { VKAPP_PAGE } from './vkapp-page.js';

export type VkAppOptions = {
  timeZone: string;
  miniAppSecret: string | null;
};

/**
 * Проверка подписи параметров запуска VK Mini Apps (HMAC-SHA256).
 * Возвращает vk_user_id при валидной подписи, иначе null.
 */
export function verifyVkLaunchParams(rawQuery: string, secret: string): string | null {
  if (!rawQuery || !secret) return null;
  const cleaned = rawQuery.startsWith('?') ? rawQuery.slice(1) : rawQuery;
  const params = new URLSearchParams(cleaned);
  const sign = params.get('sign');
  const userId = params.get('vk_user_id');
  if (!sign || !userId || !/^[1-9]\d{0,19}$/.test(userId)) return null;

  const vkEntries: Array<[string, string]> = [];
  for (const [key, value] of params.entries()) {
    if (key.startsWith('vk_')) vkEntries.push([key, value]);
  }
  vkEntries.sort(([a], [b]) => a.localeCompare(b, 'en-US'));
  const canonical = new URLSearchParams(vkEntries).toString();
  const expected = createHmac('sha256', secret)
    .update(canonical)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const expectedBuf = Buffer.from(expected);
  const signBuf = Buffer.from(sign);
  if (expectedBuf.length !== signBuf.length) return null;
  return timingSafeEqual(expectedBuf, signBuf) ? userId : null;
}

export function registerVkApp(app: FastifyInstance, prisma: PrismaClient, options: VkAppOptions): void {
  const schedules = new PrismaScheduleRepository(prisma);
  const userRepo = new PrismaUserRepository(prisma);
  const users = createUserService(userRepo);

  const extractVkUserId = (request: FastifyRequest): string | null => {
    if (!options.miniAppSecret) return null;
    const header = request.headers['x-vk-launch-params'];
    if (typeof header !== 'string' || !header.trim()) return null;
    return verifyVkLaunchParams(header, options.miniAppSecret);
  };

  app.get('/', async (_request, reply) => reply.type('text/html; charset=utf-8').send(VKAPP_PAGE));
  app.get('/vkapp', async (_request, reply) => reply.type('text/html; charset=utf-8').send(VKAPP_PAGE));

  app.get('/api/vkapp/bootstrap', async (request) => {
    const groups = prisma.group?.findMany
      ? (await prisma.group.findMany({ where: { active: true }, orderBy: { code: 'asc' }, select: { code: true } })).map((g) => g.code)
      : [];
    const weeks = prisma.scheduleHead?.findMany
      ? (await prisma.scheduleHead.findMany({
        distinct: ['weekStart'],
        orderBy: { weekStart: 'desc' },
        take: 8,
        select: { weekStart: true },
      })).map((row) => formatUtcDate(row.weekStart))
      : [];
    const today = todayInTimeZone(new Date(), options.timeZone);
    const vkId = extractVkUserId(request);
    const vkUser = vkId ? await users.getOrCreateUser(vkId) : null;

    return {
      today,
      currentWeekStart: weekStartForDate(today),
      groups,
      weeks,
      vkUser: vkUser
        ? { vkId: vkUser.vkId, groupCode: vkUser.groupCode, changeNotifications: vkUser.changeNotifications }
        : null,
    };
  });

  app.post<{ Body: { groupCode?: string; changeNotifications?: boolean } }>('/api/vkapp/profile', async (request, reply) => {
    const vkId = extractVkUserId(request);
    if (!vkId) return reply.code(401).send({ error: 'Синхронизация профиля доступна внутри ВКонтакте.' });
    const { groupCode, changeNotifications } = request.body ?? {};
    let profile = await users.getOrCreateUser(vkId);
    if (typeof groupCode === 'string' && groupCode.trim()) {
      profile = await users.setUserGroup(vkId, groupCode.trim());
    }
    if (typeof changeNotifications === 'boolean') {
      await users.setChangeNotifications(vkId, changeNotifications);
      profile = { ...profile, changeNotifications };
    }
    return { vkId: profile.vkId, groupCode: profile.groupCode, changeNotifications: profile.changeNotifications };
  });

  app.get<{ Querystring: { group?: string; date?: string } }>('/api/vkapp/schedule', async (request, reply) => {
    const group = request.query.group?.trim();
    const date = request.query.date?.trim() || todayInTimeZone(new Date(), options.timeZone);
    if (!group) return reply.code(400).send({ error: 'Выберите группу.' });
    try {
      const result = await schedules.getSchedule(group, date);
      return { date, ...result };
    } catch {
      return reply.code(400).send({ error: 'Некорректная дата.' });
    }
  });

  app.get<{ Querystring: { group?: string; week?: string } }>('/api/vkapp/week', async (request, reply) => {
    const group = request.query.group?.trim();
    const rawWeek = request.query.week?.trim();
    if (!group) return reply.code(400).send({ error: 'Выберите группу.' });
    try {
      const weekStart = rawWeek ? weekStartForDate(rawWeek) : weekStartForDate(todayInTimeZone(new Date(), options.timeZone));
      const dates = Array.from({ length: 7 }, (_, index) => dateForWeekday(weekStart, index + 1));
      const days = await Promise.all(dates.map(async (date) => ({ date, ...await schedules.getSchedule(group, date) })));
      return { weekStart, days };
    } catch {
      return reply.code(400).send({ error: 'Некорректная дата недели.' });
    }
  });

  app.get<{ Querystring: { group?: string } }>('/api/vkapp/changes', async (request, reply) => {
    const group = request.query.group?.trim();
    if (!group) return reply.code(400).send({ error: 'Выберите группу.' });
    const items = await schedules.getRecentChangeItems(group);
    const text = await schedules.getRecentChanges(group);
    return { group, text, items };
  });
}

function todayInTimeZone(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
