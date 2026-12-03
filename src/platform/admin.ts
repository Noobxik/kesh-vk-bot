import { randomUUID, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PrismaClient } from '../generated/prisma/client.js';
import { createImportService, MAX_IMPORT_FILE_BYTES } from '../modules/import/service.js';
import { discoverXlsxWeekdays, parseXlsx } from '../modules/import/xlsx.js';
import { dateForWeekday } from '../modules/schedule/calendar.js';
import { PrismaScheduleRepository } from '../modules/schedule/repository.js';

type Job = { id: string; status: 'running' | 'done' | 'failed'; total: number; done: number; problems: Array<{ group: string; message: string }> };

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
      if (!fileName?.toLowerCase().endsWith('.xlsx') || !content || !weekStart) return reply.code(400).send({ error: 'Выберите файл XLSX и понедельник недели.' });
      let bytes: Buffer;
      try {
        dateForWeekday(weekStart, 1);
        bytes = Buffer.from(content, 'base64');
        if (!bytes.length || bytes.length > MAX_IMPORT_FILE_BYTES) throw new Error();
      } catch { return reply.code(400).send({ error: 'Проверьте дату и размер файла (до 20 МиБ).' }); }
      const current: Job = { id: randomUUID(), status: 'running', total: 0, done: 0, problems: [] };
      job = current;
      void runImport(current, bytes, fileName, weekStart, showParallelOptions === true, confirmEmptyDays === true).catch((error: unknown) => {
        current.status = 'failed';
        current.problems.push({ group: 'Файл', message: error instanceof Error ? error.message : String(error) });
      });
      return { id: current.id, status: current.status };
    },
  );

  async function runImport(current: Job, bytes: Buffer, fileName: string, weekStart: string, showParallelOptions: boolean, confirmEmptyDays: boolean): Promise<void> {
    const weekdays = discoverXlsxWeekdays(bytes);
    const groups = [...weekdays.keys()].sort((a, b) => a.localeCompare(b, 'ru'));
    if (!groups.length) throw new Error('В файле не найдены группы и дни недели.');
    current.total = groups.length;
    const dates = Array.from({ length: 7 }, (_, index) => dateForWeekday(weekStart, index + 1));
    const scanned = await parseXlsx(bytes, {
      weekStart, mode: 'partial_dates',
      areas: groups.flatMap((groupCode) => dates.map((date) => ({ groupCode, date }))), confirmedEmptyAreas: [],
    });
    for (const groupCode of groups) {
      try {
        const groupLessons = scanned.lessons.filter((lesson) => lesson.groupCode === groupCode);
        const nonEmpty = new Set(groupLessons.map((lesson) => lesson.date));
        const omittedIssues = (scanned.issueAreas ?? []).filter((area) => area.groupCode === groupCode && !nonEmpty.has(area.date) && area.issue.blocking);
        if (omittedIssues.length) {
          throw new Error(`Нужна проверка: ${omittedIssues.slice(0, 8).map(({ date, issue }) => `${date}, ${issue.sourceLocation}: ${issue.code}`).join(', ')}`);
        }
        const emptyDates = confirmEmptyDays ? (weekdays.get(groupCode) ?? []).map((weekday) => dateForWeekday(weekStart, weekday)).filter((date) => !nonEmpty.has(date)) : [];
        const areas = [...new Set([...nonEmpty, ...emptyDates])].map((date) => ({ groupCode, date }));
        const confirmedEmptyAreas = emptyDates.map((date) => ({ groupCode, date }));
        if (!areas.length) throw new Error('В группе нет распознанных занятий.');
        const { draftId } = await imports.prepareImport(bytes, 'xlsx', fileName, {
          weekStart, mode: 'partial_dates', areas, confirmedEmptyAreas,
        });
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
            const labels = items.map((item) => {
              const lesson = item.parsed[0]!;
              if (!lesson.teacher.known || !lesson.teacher.value || lesson.subgroup.known) return '';
              return `вариант:${lesson.teacher.value}`;
            });
            if (labels.some((label) => !label) || new Set(labels).size !== labels.length) continue;
            items.forEach((item, index) => {
              const lesson = item.parsed[0]!;
              item.resolution = {
                kind: 'fix', reason: 'Оператор разрешил показать параллельные занятия без назначения подгрупп.',
                lessons: [{ ...lesson, subgroup: { known: true, value: labels[index]! } }],
              };
              changed = true;
            });
          }
          if (changed) await imports.applyDraftEdits(draftId, draft);
        }
        const preview = await imports.previewImport(draftId);
        const blocking = preview.issues.filter((issue) => issue.blocking);
        if (blocking.length) throw new Error(`Нужна проверка черновика ${draftId}: ${blocking.map((issue) => `${issue.sourceLocation}: ${issue.code}`).slice(0, 8).join(', ')}.`);
        await imports.publishImport(draftId, preview.previewToken);
      } catch (error) {
        current.problems.push({ group: groupCode, message: error instanceof Error ? error.message : String(error) });
      }
      current.done++;
    }
    current.status = 'done';
  }
}

const ADMIN_PAGE = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>КЭШ — расписание</title>
<style>body{font:16px system-ui;margin:0;background:#f5f6fa;color:#202536}main{max-width:1000px;margin:auto;padding:32px 20px}h1{margin-bottom:4px}section{background:white;border-radius:14px;padding:22px;margin:18px 0;box-shadow:0 2px 14px #1820360e}label{display:block;margin:12px 0}input,select,button{font:inherit;padding:9px;border:1px solid #c8cfdd;border-radius:8px}button{background:#3159d7;color:white;border:0;cursor:pointer}button:disabled{opacity:.5}#status{white-space:pre-wrap}article{border-top:1px solid #e6e9ef;padding:12px 0}small{color:#555}</style></head>
<body><main><h1>КЭШ · расписание</h1><p>Загрузка и просмотр расписания групп</p>
<section><h2>Загрузить расписание</h2><p>Укажите понедельник нужной недели и выберите файл Excel. Дни без занятий не считаются автоматически пустыми.</p>
<form id="upload"><label>Понедельник недели <input id="uploadWeek" type="date" required></label><label>Файл XLSX <input id="file" type="file" accept=".xlsx" required></label><label><input id="parallel" type="checkbox"> Показывать параллельные занятия как варианты, если подгруппы не указаны</label><label><input id="emptyDays" type="checkbox"> Подтверждаю: пустой день в файле означает, что занятий нет</label><button id="send">Загрузить и опубликовать</button></form><p id="status"></p></section>
<section><h2>Посмотреть расписание</h2><label>Группа <select id="group"></select></label><label>Понедельник недели <input id="viewWeek" type="date"></label><button id="show">Показать</button><div id="schedule"></div></section></main>
<script>
const $=id=>document.getElementById(id);const status=$('status');
async function request(url,options){const response=await fetch(url,options);const data=await response.json();if(!response.ok)throw new Error(data.error||'Ошибка запроса');return data;}
function monday(){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
$('uploadWeek').value=$('viewWeek').value=monday();
async function groups(){const all=await request('/admin/api/groups');const old=$('group').value;$('group').replaceChildren();for(const item of all){const o=document.createElement('option');o.value=o.textContent=item.code;$('group').append(o);}if(old)$('group').value=old;}
async function poll(){const j=await request('/admin/api/job');if(j.status==='idle')return;status.textContent='Обработано групп: '+j.done+' из '+j.total+(j.status==='running'?' · загрузка продолжается':' · завершено')+(j.problems.length?'\\nТребуют проверки:\\n'+j.problems.map(p=>p.group+': '+p.message).join('\\n'):'');$('send').disabled=j.status==='running';if(j.status==='running')setTimeout(poll,1500);else await groups();}
$('upload').addEventListener('submit',async e=>{e.preventDefault();$('send').disabled=true;try{const file=$('file').files[0];if(file.size>20*1024*1024)throw Error('Максимум 20 МиБ.');const content=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);});await request('/admin/api/import',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({fileName:file.name,content,weekStart:$('uploadWeek').value,showParallelOptions:$('parallel').checked,confirmEmptyDays:$('emptyDays').checked})});await poll();}catch(error){status.textContent=error.message;$('send').disabled=false;}});
$('show').addEventListener('click',async()=>{const container=$('schedule');container.replaceChildren();try{const data=await request('/admin/api/schedule?'+new URLSearchParams({group:$('group').value,week:$('viewWeek').value}));for(const day of data){const a=document.createElement('article');const h=document.createElement('strong');h.textContent=day.date;a.append(h);const p=document.createElement('p');p.textContent=day.status==='not_loaded'?'Расписание не загружено':day.lessons.length?day.lessons.map(l=>l.number+'. '+l.subject+' · '+(l.teacher.known?l.teacher.value||'преподаватель не указан':'преподаватель не указан')+' · '+(l.room.known?l.room.value||'кабинет не указан':'кабинет не указан')).join('\\n'):'Занятий нет';p.style.whiteSpace='pre-wrap';a.append(p);container.append(a);}}catch(error){container.textContent=error.message;}});
groups().then(poll).catch(error=>status.textContent=error.message);
</script></body></html>`;
