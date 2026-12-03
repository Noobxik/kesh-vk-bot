import { it, expect } from 'vitest';

const weekStart = '2026-11-23';
const groupCode = 'G-01';
const scope = {
  weekStart,
  mode: 'partial_dates' as const,
  areas: [
    { groupCode, date: '2026-11-26' },
    { groupCode, date: '2026-11-27' },
  ],
  confirmedEmptyAreas: [],
};

function lesson(overrides: Record<string, unknown> = {}) {
  return {
    groupCode,
    date: '2026-11-26',
    number: 3,
    startTime: { known: true, value: '10:00' },
    endTime: { known: true, value: '11:30' },
    subject: 'Алгебра',
    teacher: { known: true, value: 'Петров П.П.' },
    address: { known: true, value: 'Корпус A' },
    room: { known: true, value: '21' },
    subgroup: { known: true, value: '1' },
    note: { known: true, value: 'Практика' },
    source: { format: 'json', location: 'fixture' },
    ...overrides,
  };
}

it('diff_detects_each_field', async () => {
  const { diffSchedules } = await import('../../src/modules/schedule/diff.js');
  const changes = [
    ['date', { date: '2026-11-27' }, 'moved'],
    ['number', { number: 4 }, 'moved'],
    ['startTime', { startTime: { known: true, value: '10:15' } }, 'modified'],
    ['endTime', { endTime: { known: true, value: '11:45' } }, 'modified'],
    ['subject', { subject: 'Геометрия' }, 'modified'],
    ['teacher', { teacher: { known: true, value: 'Сидоров С.С.' } }, 'modified'],
    ['address', { address: { known: true, value: 'Корпус B' } }, 'modified'],
    ['room', { room: { known: true, value: '22' } }, 'modified'],
    ['subgroup', { subgroup: { known: true, value: '2' } }, 'modified'],
    ['note', { note: { known: true, value: 'Лекция' } }, 'modified'],
  ] as const;

  for (const [field, change, kind] of changes) {
    const result = diffSchedules([lesson()], [lesson(change)], scope);
    expect(result).toHaveLength(1);
    expect(result[0]?.kind).toBe(kind);
    expect(result[0]?.changedFields).toContain(field);
    expect(result[0]?.before).toMatchObject(lesson());
    expect(result[0]?.after).toMatchObject(lesson(change));
  }
});

it('diff_moves_only_unambiguous_lesson', async () => {
  const { diffSchedules } = await import('../../src/modules/schedule/diff.js');
  const moved = diffSchedules(
    [lesson()],
    [lesson({ date: '2026-11-27', number: 4 })],
    scope,
  );
  expect(moved).toEqual([expect.objectContaining({
    kind: 'moved',
    changedFields: ['date', 'number'],
    needsReview: false,
  })]);

  const duplicateBefore = [lesson(), lesson({ source: { format: 'json', location: 'second' } })];
  const duplicateAfter = [
    lesson({ date: '2026-11-27', number: 4 }),
    lesson({ date: '2026-11-27', number: 4, source: { format: 'json', location: 'second' } }),
  ];
  const ambiguous = diffSchedules(duplicateBefore, duplicateAfter, scope);
  expect(ambiguous).toHaveLength(4);
  expect(ambiguous.every((change) => change.kind === 'added' || change.kind === 'removed')).toBe(true);
  expect(ambiguous.every((change) => change.needsReview)).toBe(true);
});

it('diff_does_not_delete_outside_scope_or_treat_unknown_as_a_confirmed_change', async () => {
  const { diffSchedules } = await import('../../src/modules/schedule/diff.js');
  const result = diffSchedules(
    [lesson(), lesson({ date: '2026-11-28', source: { format: 'json', location: 'outside' } })],
    [lesson({ teacher: { known: false } })],
    scope,
  );
  expect(result).toHaveLength(1);
  expect(result[0]).toMatchObject({
    kind: 'modified',
    changedFields: ['teacher'],
    needsReview: true,
    before: { teacher: { known: true, value: 'Петров П.П.' } },
    after: { teacher: { known: false } },
  });
});
