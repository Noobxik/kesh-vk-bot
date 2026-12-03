import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import * as XLSX from 'xlsx';
import { createPrismaClient } from '../dist/db/prisma.js';
import { parseXlsx } from '../dist/modules/import/xlsx.js';
import { createImportService } from '../dist/modules/import/service.js';

// One-time, user-approved test import. The week is an explicit test assumption.
const file = '/opt/kesh-bot/uploads/schedule-074dd25279da7126.xlsx';
const weekStart = '2026-11-30';
const bytes = new Uint8Array(await readFile(file));
const workbook = XLSX.read(bytes, { type: 'array' });
const groups = new Set();
for (const sheet of Object.values(workbook.Sheets)) {
  for (const [address, cell] of Object.entries(sheet)) {
    if (address.startsWith('!') || typeof cell?.v !== 'string') continue;
    const point = XLSX.utils.decode_cell(address);
    const next = sheet[XLSX.utils.encode_cell({ r: point.r + 1, c: point.c })];
    if (typeof next?.v === 'string' && /^понедельник$/i.test(next.v.trim())) groups.add(cell.v.trim());
  }
}
const dates = Array.from({ length: 7 }, (_, i) => {
  const date = new Date(`${weekStart}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + i);
  return date.toISOString().slice(0, 10);
});
const scanScope = {
  weekStart,
  mode: 'partial_dates',
  areas: [...groups].flatMap((groupCode) => dates.map((date) => ({ groupCode, date }))),
  confirmedEmptyAreas: [],
};
const scanned = await parseXlsx(bytes, scanScope);
const prisma = createPrismaClient(process.env.DATABASE_URL);
const imports = createImportService(prisma);
let published = 0;
const problems = [];
try {
  for (const groupCode of groups) {
    const groupLessons = scanned.lessons.filter((lesson) => lesson.groupCode === groupCode);
    const areas = [...new Set(groupLessons.map((lesson) => lesson.date))].map((date) => ({ groupCode, date }));
    if (areas.length === 0) { problems.push({ groupCode, reason: 'no lessons' }); continue; }
    const scope = { weekStart, mode: 'partial_dates', areas, confirmedEmptyAreas: [] };
    try {
      const { draftId } = await imports.prepareImport(bytes, 'xlsx', file, scope);
      const draft = await imports.exportDraft(draftId);
      const bySlot = new Map();
      for (const item of draft.items) for (const lesson of item.parsed) {
        const key = `${lesson.date}:${lesson.number}`;
        const items = bySlot.get(key) ?? [];
        items.push({ item, lesson });
        bySlot.set(key, items);
      }
      let edits = 0;
      for (const items of bySlot.values()) {
        if (items.length < 2) continue;
        const approved = items.every(({ lesson }) => lesson.subject === 'Учебная практика'
          && (groupCode === '25ПКД-127' || groupCode === '25ПКД-129Д')
          && lesson.teacher.known && lesson.teacher.value);
        if (!approved) continue;
        for (const { item, lesson } of items) {
          item.resolution = {
            kind: 'fix',
            reason: 'Тестовый импорт: пользователь подтвердил показ обоих вариантов без назначения подгрупп.',
            lessons: [{ ...lesson, subgroup: { known: true, value: `вариант:${lesson.teacher.value}` } }],
          };
          edits++;
        }
      }
      if (edits) await imports.applyDraftEdits(draftId, draft);
      const preview = await imports.previewImport(draftId);
      const blocking = preview.issues.filter((issue) => issue.blocking);
      if (blocking.length) { problems.push({ groupCode, draftId, issues: blocking.map((issue) => issue.code) }); continue; }
      await imports.publishImport(draftId, preview.previewToken);
      published++;
      console.log(`Published ${published}/${groups.size}: ${groupCode} (${groupLessons.length} lessons)`);
    } catch (error) {
      problems.push({ groupCode, reason: error instanceof Error ? error.message : String(error) });
      console.log(`Failed ${groupCode}: ${problems.at(-1).reason}`);
    }
  }
  console.log(JSON.stringify({ groupCount: groups.size, lessonCount: scanned.lessons.length, published, problems }));
} finally {
  await prisma.$disconnect();
}
