import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('json_clean_records_import_and_null_is_unknown', () => {
  const script = `
    import { readFileSync } from 'node:fs';
    const { parseJson } = await import('./src/modules/import/json.ts');
    const parsed = parseJson(new Uint8Array(readFileSync('./tests/fixtures/json/clean.json')), {
      weekStart: '2026-11-23',
      mode: 'partial_dates',
      areas: [{ groupCode: 'G-CLEAN', date: '2026-11-26' }],
      confirmedEmptyAreas: [],
    });
    const lesson = parsed.lessons[0];
    console.log(JSON.stringify({
      count: parsed.lessons.length,
      date: lesson?.date,
      number: lesson?.number,
      startTime: lesson?.startTime,
      endTime: lesson?.endTime,
      teacher: lesson?.teacher,
      address: lesson?.address,
      source: lesson?.source.location,
      issueCount: parsed.issues.length,
    }));
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({
    count: 1,
    date: '2026-11-26',
    number: 3,
    startTime: { known: true, value: '10:00' },
    endTime: { known: true, value: '11:30' },
    teacher: { known: false },
    address: { known: true, value: 'Корпус A' },
    source: 'days.Четверг[0]',
    issueCount: 0,
  });
});

it('json_malformed_rows_remain_traceable_and_block_publication', () => {
  const script = `
    import { readFileSync } from 'node:fs';
    const { parseJson } = await import('./src/modules/import/json.ts');
    const { validateParsedImport } = await import('./src/modules/import/validate.ts');
    const scope = {
      weekStart: '2026-11-23',
      mode: 'partial_dates',
      areas: [{ groupCode: 'G-BROKEN', date: '2026-11-26' }],
      confirmedEmptyAreas: [],
    };
    const parsed = parseJson(new Uint8Array(readFileSync('./tests/fixtures/json/malformed.json')), scope);
    const issues = validateParsedImport(parsed, scope);
    console.log(JSON.stringify({
      sources: parsed.sourceItems.map((item) => item.location),
      lessonCount: parsed.lessons.length,
      invalidTimes: parsed.lessons.filter((lesson) => lesson.startTime.known === false).length,
      issueLocations: issues.map((issue) => issue.sourceLocation),
      issueCodes: [...new Set(issues.map((issue) => issue.code))].sort(),
    }));
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  const output = JSON.parse(result.stdout) as {
    sources: string[];
    lessonCount: number;
    invalidTimes: number;
    issueLocations: string[];
    issueCodes: string[];
  };
  expect(output.sources).toEqual(Array.from({ length: 5 }, (_, index) => `days.Четверг[${index}]`));
  expect(output.lessonCount).toBe(4);
  expect(output.invalidTimes).toBe(2);
  expect(output.issueCodes).toEqual(['duplicate_slot', 'invalid_lesson_number', 'invalid_time', 'suspicious_subject']);
  for (const index of [0, 1, 3, 4]) {
    expect(output.issueLocations).toContain(`days.Четверг[${index}]`);
  }
  expect(output.issueLocations).not.toContain('days.Четверг[2]');
});

it('json_validator_requires_confirmation_for_an_empty_area', () => {
  const script = `
    const { validateParsedImport } = await import('./src/modules/import/validate.ts');
    const scope = {
      weekStart: '2026-11-23',
      mode: 'partial_dates',
      areas: [{ groupCode: 'G-EMPTY', date: '2026-11-26' }],
      confirmedEmptyAreas: [],
    };
    const issues = validateParsedImport({ lessons: [], issues: [], sourceItems: [] }, scope);
    console.log(JSON.stringify(issues.map((issue) => issue.code)));
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual(['empty_area_unconfirmed']);
});
