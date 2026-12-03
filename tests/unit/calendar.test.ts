import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('weekday_maps_to_explicit_week_and_rejects_non_mondays', () => {
  const script = `
    import { existsSync } from 'node:fs';

    if (!existsSync('./src/modules/schedule/calendar.ts')) {
      console.log(JSON.stringify({ available: false }));
    } else {
      const { dateForWeekday } = await import('./src/modules/schedule/calendar.ts');
      let rejectsNonMonday = false;
      let rejectsInvalidWeekday = false;
      try { dateForWeekday('2026-11-24', 1); } catch { rejectsNonMonday = true; }
      try { dateForWeekday('2026-11-23', 0); } catch { rejectsInvalidWeekday = true; }
      console.log(JSON.stringify({
        thursday: dateForWeekday('2026-11-23', 4),
        monthBoundary: dateForWeekday('2026-11-30', 5),
        yearBoundary: dateForWeekday('2026-12-28', 7),
        rejectsNonMonday,
        rejectsInvalidWeekday,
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
    thursday: '2026-11-26',
    monthBoundary: '2026-12-04',
    yearBoundary: '2027-01-03',
    rejectsNonMonday: true,
    rejectsInvalidWeekday: true,
  });
});
