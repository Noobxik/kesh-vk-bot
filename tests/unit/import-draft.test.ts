import { it, expect } from 'vitest';

const scope = {
  weekStart: '2026-11-23',
  mode: 'partial_dates' as const,
  areas: [{ groupCode: 'G-BROKEN', date: '2026-11-26' }],
  confirmedEmptyAreas: [],
};

it('draft_requires_explicit_resolution_and_keeps_source_items_immutable', async () => {
  const { parseJson } = await import('../../src/modules/import/json.js');
  const { validateParsedImport } = await import('../../src/modules/import/validate.js');
  const { createDraftDocument, applyDraftEdits, validateDraftDocument } = await import('../../src/modules/import/draft.js');
  const { readFileSync } = await import('node:fs');
  const parsed = parseJson(new Uint8Array(readFileSync('./tests/fixtures/json/malformed.json')), scope);
  const draft = createDraftDocument({
    draftId: 'draft-1',
    fileHash: 'abc',
    format: 'json',
    scope,
    parsed,
    issues: validateParsedImport(parsed, scope),
  });

  expect(validateDraftDocument(draft)).toEqual(expect.arrayContaining([
    expect.objectContaining({ code: 'invalid_lesson_number', sourceLocation: 'days.Четверг[0]' }),
  ]));

  const edited = structuredClone(draft);
  for (const item of edited.items) {
    if (item.issues.some((issue) => issue.blocking)) {
      item.resolution = { kind: 'exclude', reason: 'Оператор исключил поврежденную строку после проверки.' };
    }
  }
  const resolved = applyDraftEdits(draft, edited);
  expect(validateDraftDocument(resolved)).toEqual([]);
  expect(resolved.items).toHaveLength(5);

  const deletedItem = structuredClone(edited);
  deletedItem.items.pop();
  expect(() => applyDraftEdits(draft, deletedItem)).toThrow(/source item set cannot change/i);
});

it('draft_rejects_changed_id_scope_or_source_text', async () => {
  const { createDraftDocument, applyDraftEdits } = await import('../../src/modules/import/draft.js');
  const document = createDraftDocument({
    draftId: 'draft-2',
    fileHash: 'abc',
    format: 'json',
    scope,
    parsed: { lessons: [], issues: [], sourceItems: [{ location: 'days.Четверг[0]', raw: { number: 3 } }] },
    issues: [],
  });
  const edited = structuredClone(document);
  edited.scope.areas[0]!.date = '2026-11-27';
  expect(() => applyDraftEdits(document, edited)).toThrow(/scope is immutable/i);

  const changedSource = structuredClone(document);
  changedSource.items[0]!.raw = { number: 4 };
  expect(() => applyDraftEdits(document, changedSource)).toThrow(/raw source is immutable/i);
});

it('draft_rejects_a_stale_export_version', async () => {
  const { createDraftDocument, applyDraftEdits } = await import('../../src/modules/import/draft.js');
  const document = createDraftDocument({
    draftId: 'draft-versioned',
    fileHash: 'abc',
    format: 'json',
    scope,
    parsed: { lessons: [], issues: [], sourceItems: [{ location: 'days.Четверг[0]', raw: { number: 3 } }] },
    issues: [],
  });
  const staleExport = structuredClone(document) as typeof document & { editVersion: number };
  staleExport.editVersion = 99;

  expect(() => applyDraftEdits(document, staleExport)).toThrow(/version|stale/i);
});

it('draft_requires_confirmed_empty_area_before_returning_ready', async () => {
  const { createDraftDocument, validateDraftDocument } = await import('../../src/modules/import/draft.js');
  const emptyScope = {
    ...scope,
    confirmedEmptyAreas: [{ groupCode: 'G-BROKEN', date: '2026-11-26' }],
  };
  const unconfirmed = createDraftDocument({
    draftId: 'draft-3',
    fileHash: 'empty',
    format: 'json',
    scope,
    parsed: { lessons: [], issues: [], sourceItems: [] },
    issues: [],
  });
  const confirmed = createDraftDocument({
    draftId: 'draft-4',
    fileHash: 'empty',
    format: 'json',
    scope: emptyScope,
    parsed: { lessons: [], issues: [], sourceItems: [] },
    issues: [],
  });
  expect(validateDraftDocument(unconfirmed).map((issue) => issue.code)).toEqual(['empty_area_unconfirmed']);
  expect(validateDraftDocument(confirmed)).toEqual([]);
});
