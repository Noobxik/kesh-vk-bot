import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('empty_known_day_differs_from_unloaded_day_and_parallel_subgroups_survive', () => {
  const script = `
    import { existsSync } from 'node:fs';

    if (!existsSync('./src/modules/schedule/repository.ts')) {
      console.log(JSON.stringify({ available: false }));
    } else {
      const { PrismaScheduleRepository } = await import('./src/modules/schedule/repository.ts');
      const date = new Date('2026-11-26T00:00:00.000Z');
      const lesson = (subgroup) => ({
        date,
        number: 3,
        startTime: '10:00', startTimeKnown: true,
        endTime: null, endTimeKnown: false,
        subject: 'Информатика',
        teacher: null, teacherKnown: true,
        address: null, addressKnown: false,
        room: subgroup, roomKnown: true,
        subgroup, subgroupKnown: true,
        note: null, noteKnown: true,
        sourceFormat: 'JSON', sourceLocation: 'days.Четверг[0]',
      });
      const makeRepository = ({ head = true, coverage = true, lessons = [] } = {}) => new PrismaScheduleRepository({
        group: { async findUnique() { return { id: 'group-1' }; } },
        scheduleHead: { async findUnique() { return head ? { revisionId: 'revision-1' } : null; } },
        scheduleCoverage: { async findUnique() { return coverage ? { complete: true } : null; } },
        lesson: { async findMany() { return lessons; } },
      });
      const empty = await makeRepository({ lessons: [] }).getSchedule('26ПКД-02', '2026-11-26');
      const unloaded = await makeRepository({ head: false }).getSchedule('26ПКД-02', '2026-11-26');
      const parallel = await makeRepository({ lessons: [lesson('1'), lesson('2')] }).getSchedule('26ПКД-02', '2026-11-26');
      console.log(JSON.stringify({ emptyLoaded: empty.status === 'loaded' && empty.lessons.length === 0, unloaded: unloaded.status, parallelCount: parallel.lessons.length, subgroups: parallel.lessons.map((item) => item.subgroup.value) }));
    }
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({
    emptyLoaded: true,
    unloaded: 'not_loaded',
    parallelCount: 2,
    subgroups: ['1', '2'],
  });
});
