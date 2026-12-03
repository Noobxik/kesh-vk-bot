import { it, expect } from 'vitest';
import { hashPreviewToken, hashPublication } from '../../src/modules/import/fingerprint.js';

const scope = {
  weekStart: '2026-11-23',
  mode: 'partial_dates' as const,
  areas: [{ groupCode: ' g-01 ', date: '2026-11-26' }],
  confirmedEmptyAreas: [],
};

function lesson(location: string, room = '20') {
  return {
    groupCode: 'G-01',
    date: '2026-11-26',
    number: 3,
    startTime: { known: true, value: '10:00' },
    endTime: { known: false },
    subject: 'Алгебра',
    teacher: { known: false },
    address: { known: false },
    room: { known: true, value: room },
    subgroup: { known: false },
    note: { known: false },
    source: { format: 'json' as const, location },
  };
}

it('publication_fingerprint_changes_with_operator_resolution_and_is_order_independent', () => {
  const first = hashPublication('file-hash', 'json', scope, [lesson('days.Четверг[0]')]);
  const corrected = hashPublication('file-hash', 'json', scope, [lesson('days.Четверг[0]', '25')]);
  const reordered = hashPublication('file-hash', 'json', scope, [lesson('days.Четверг[1]'), lesson('days.Четверг[0]')]);
  const reorderedAgain = hashPublication('file-hash', 'json', scope, [lesson('days.Четверг[0]'), lesson('days.Четверг[1]')]);

  expect(corrected).not.toBe(first);
  expect(reorderedAgain).toBe(reordered);
});

it('preview_token_binds_the_schedule_snapshot_and_resolved_content', () => {
  const publication = hashPublication('file-hash', 'json', scope, [lesson('days.Четверг[0]')]);
  expect(hashPreviewToken(null, publication)).not.toBe(hashPreviewToken('revision-2', publication));
  expect(hashPreviewToken(null, publication)).not.toBe(hashPreviewToken(null, `${publication}-changed`));
});
