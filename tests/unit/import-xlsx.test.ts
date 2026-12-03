import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('xlsx_merged_description_yields_two_slots_not_repeated_tail', () => {
  const script = `
    import { existsSync } from 'node:fs';
    import * as XLSX from 'xlsx';

    if (!existsSync('./src/modules/import/xlsx.ts')) {
      console.log(JSON.stringify({ available: false }));
    } else {
      const { parseXlsx } = await import('./src/modules/import/xlsx.ts');
      const worksheet = XLSX.utils.aoa_to_sheet(Array.from({ length: 14 }, () => Array(20).fill(null)));
      worksheet['C1'] = { t: 's', v: 'G-01' };
      worksheet['C2'] = { t: 's', v: 'Четверг' };
      worksheet['C3'] = { t: 'n', v: 3 };
      worksheet['D3'] = { t: 's', v: '10:00-11:30' };
      worksheet['E3'] = { t: 's', v: 'Математика\\n\\nГлавный корпус\\n21\\nЛабораторная' };
      worksheet['C4'] = { t: 'n', v: 4 };
      worksheet['D4'] = { t: 's', v: '11:40-13:10' };
      worksheet['C8'] = { t: 'n', v: 8 };
      worksheet['D8'] = { t: 's', v: '15:20-16:50' };
      worksheet['E8'] = { t: 's', v: 'История\\nИванов И.И.\\nГлавный корпус\\n12' };
      worksheet['!merges'] = [
        'C1:E1', 'C1:T1', 'E3:E4', 'C8:C12', 'D8:D12', 'E8:E12',
      ].map((range) => XLSX.utils.decode_range(range));
      worksheet['!ref'] = 'C1:T14';
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Schedule');
      const bytes = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      const parsed = await parseXlsx(new Uint8Array(bytes), {
        weekStart: '2026-11-23',
        mode: 'partial_dates',
        areas: [{ groupCode: 'G-01', date: '2026-11-26' }],
        confirmedEmptyAreas: [],
      });
      console.log(JSON.stringify({
        slots: parsed.lessons.map((lesson) => lesson.number),
        firstTeacher: parsed.lessons[0]?.teacher,
        firstAddress: parsed.lessons[0]?.address,
        firstNote: parsed.lessons[0]?.note,
        slotEightCount: parsed.lessons.filter((lesson) => lesson.number === 8).length,
        sourceCount: parsed.sourceItems.length,
      }));
    }
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({
    slots: [3, 4, 8],
    firstTeacher: { known: true, value: null },
    firstAddress: { known: true, value: 'Главный корпус' },
    firstNote: { known: true, value: 'Лабораторная' },
    slotEightCount: 1,
    sourceCount: 3,
  });
});

it('xlsx_keeps_parallel_descriptions_under_a_shared_number_for_review', () => {
  const script = `
    import * as XLSX from 'xlsx';
    const { parseXlsx } = await import('./src/modules/import/xlsx.ts');
    const worksheet = XLSX.utils.aoa_to_sheet(Array.from({ length: 8 }, () => Array(5).fill(null)));
    worksheet['C1'] = { t: 's', v: 'G-02' };
    worksheet['C2'] = { t: 's', v: 'Четверг' };
    worksheet['C3'] = { t: 'n', v: 3 };
    worksheet['D3'] = { t: 's', v: '10:00' };
    worksheet['E3'] = { t: 's', v: 'Физика\\nПреподаватель 1' };
    worksheet['E4'] = { t: 's', v: 'Химия\\nПреподаватель 2' };
    worksheet['!merges'] = ['C1:E1', 'C3:C4', 'D3:D4']
      .map((range) => XLSX.utils.decode_range(range));
    worksheet['!ref'] = 'C1:E8';
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Schedule');
    const bytes = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const parsed = await parseXlsx(new Uint8Array(bytes), {
      weekStart: '2026-11-23',
      mode: 'partial_dates',
      areas: [{ groupCode: 'G-02', date: '2026-11-26' }],
      confirmedEmptyAreas: [],
    });
    console.log(JSON.stringify({
      subjects: parsed.lessons.map((lesson) => lesson.subject),
      locations: parsed.sourceItems.map((item) => item.location),
      issues: parsed.issues.map((issue) => issue.code),
    }));
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  const output = JSON.parse(result.stdout) as { subjects: string[]; locations: string[]; issues: string[] };
  expect(output.subjects).toEqual(['Физика', 'Химия']);
  expect(output.locations).toHaveLength(2);
  expect(output.issues).toContain('duplicate_slot');
  expect(output.issues).not.toContain('orphan_description');
});

it('xlsx_scopes_blocks_and_checks_text_excel_and_invalid_times', () => {
  const script = `
    import * as XLSX from 'xlsx';
    const { parseXlsx } = await import('./src/modules/import/xlsx.ts');
    const worksheet = XLSX.utils.aoa_to_sheet(Array.from({ length: 13 }, () => Array(16).fill(null)));
    worksheet['C1'] = { t: 's', v: 'G-H' };
    worksheet['C2'] = { t: 's', v: 'Четверг' };
    worksheet['F2'] = { t: 's', v: 'Пятница' };
    worksheet['C3'] = { t: 'n', v: 1 };
    worksheet['D3'] = { t: 's', v: '10:00' };
    worksheet['E3'] = { t: 's', v: 'Текстовое время' };
    worksheet['F3'] = { t: 'n', v: 2 };
    worksheet['G3'] = { t: 'n', v: 0.5, z: 'h:mm' };
    worksheet['H3'] = { t: 's', v: 'Числовое время' };
    worksheet['J1'] = { t: 's', v: 'G-J' };
    worksheet['J2'] = { t: 's', v: 'Суббота' };
    worksheet['J3'] = { t: 'n', v: 3 };
    worksheet['K3'] = { t: 's', v: '12:00' };
    worksheet['L3'] = { t: 's', v: 'Вне области' };
    worksheet['C8'] = { t: 's', v: 'G-V' };
    worksheet['C9'] = { t: 's', v: 'Вторник' };
    worksheet['C10'] = { t: 'n', v: 1 };
    worksheet['D10'] = { t: 'n', v: 0.5, z: 'dd/mm/yyyy hh:mm' };
    worksheet['E10'] = { t: 's', v: 'Недопустимое время' };
    worksheet['!merges'] = ['C1:E1', 'C1:H1', 'J1:L1', 'C8:E8']
      .map((range) => XLSX.utils.decode_range(range));
    worksheet['!ref'] = 'C1:L13';
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Schedule');
    const bytes = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const parsed = await parseXlsx(new Uint8Array(bytes), {
      weekStart: '2026-11-23',
      mode: 'partial_dates',
      areas: [
        { groupCode: 'G-H', date: '2026-11-26' },
        { groupCode: 'G-V', date: '2026-11-24' },
      ],
      confirmedEmptyAreas: [],
    });
    console.log(JSON.stringify({
      groupDates: parsed.lessons.map((lesson) => [lesson.groupCode, lesson.date]),
      times: parsed.lessons.map((lesson) => lesson.startTime),
      issueCodes: parsed.issues.map((issue) => issue.code),
      sources: parsed.sourceItems.length,
    }));
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({
    groupDates: [['G-H', '2026-11-26'], ['G-V', '2026-11-24']],
    times: [{ known: true, value: '10:00' }, { known: false }],
    issueCodes: ['invalid_time'],
    sources: 2,
  });
});

it('xlsx_empty_sheet_returns_a_blocking_discovery_issue', () => {
  const script = `
    import * as XLSX from 'xlsx';
    const { parseXlsx } = await import('./src/modules/import/xlsx.ts');
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([]), 'Empty');
    const bytes = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const parsed = await parseXlsx(new Uint8Array(bytes), {
      weekStart: '2026-11-23',
      mode: 'partial_dates',
      areas: [{ groupCode: 'G-01', date: '2026-11-26' }],
      confirmedEmptyAreas: [],
    });
    console.log(JSON.stringify({ lessons: parsed.lessons.length, issues: parsed.issues.map((issue) => issue.code) }));
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({ lessons: 0, issues: ['no_schedule_blocks'] });
});
