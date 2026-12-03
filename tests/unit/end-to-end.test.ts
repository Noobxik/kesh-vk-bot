import * as XLSX from 'xlsx';
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';

it('full_flow_json_to_xlsx_change', async () => {
  const { parseJson } = await import('../../src/modules/import/json.js');
  const { parseXlsx } = await import('../../src/modules/import/xlsx.js');
  const { diffSchedules } = await import('../../src/modules/schedule/diff.js');
  const { renderChanges } = await import('../../src/modules/notifications/renderer.js');
  const scope = {
    weekStart: '2026-11-23',
    mode: 'partial_dates' as const,
    areas: [{ groupCode: 'G-CLEAN', date: '2026-11-26' }],
    confirmedEmptyAreas: [],
  };
  const before = parseJson(new Uint8Array(readFileSync('./tests/fixtures/json/clean.json')), scope);
  const worksheet = XLSX.utils.aoa_to_sheet(Array.from({ length: 8 }, () => Array(5).fill(null)));
  worksheet['C1'] = { t: 's', v: 'G-CLEAN' };
  worksheet['C2'] = { t: 's', v: 'Четверг' };
  worksheet['C3'] = { t: 'n', v: 3 };
  worksheet['D3'] = { t: 's', v: '10:00-11:30' };
  worksheet['E3'] = { t: 's', v: 'Алгебра\n\nКорпус A\n25' };
  worksheet['!merges'] = ['C1:E1'].map((range) => XLSX.utils.decode_range(range));
  worksheet['!ref'] = 'C1:E8';
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Schedule');
  const bytes = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  const after = await parseXlsx(new Uint8Array(bytes), scope);
  const changes = diffSchedules(before.lessons, after.lessons, scope);
  const message = renderChanges(changes);
  const fakeVk = { async send(_vkId: string, text: string, randomId: number) { return { text, randomId }; } };
  const sent = await fakeVk.send('123456', message, 789);

  expect(changes).toHaveLength(1);
  expect(changes[0]).toMatchObject({ kind: 'modified', changedFields: ['teacher', 'room'], needsReview: false });
  expect(sent.text).toContain('21 → 25');
  expect(sent.randomId).toBe(789);
});

it('bad_import_does_not_become_publishable', async () => {
  const { parseJson } = await import('../../src/modules/import/json.js');
  const { validateParsedImport } = await import('../../src/modules/import/validate.js');
  const { createDraftDocument, validateDraftDocument } = await import('../../src/modules/import/draft.js');
  const scope = {
    weekStart: '2026-11-23',
    mode: 'partial_dates' as const,
    areas: [{ groupCode: 'G-BROKEN', date: '2026-11-26' }],
    confirmedEmptyAreas: [],
  };
  const parsed = parseJson(new Uint8Array(readFileSync('./tests/fixtures/json/malformed.json')), scope);
  const draft = createDraftDocument({
    draftId: 'bad-import',
    fileHash: 'bad-hash',
    format: 'json',
    scope,
    parsed,
    issues: validateParsedImport(parsed, scope),
  });

  expect(validateDraftDocument(draft).some((issue) => issue.blocking)).toBe(true);
  expect(draft.items).toHaveLength(5);
  expect(draft.items.every((item) => item.sourceLocation.startsWith('days.Четверг['))).toBe(true);
});
