import { it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createPrismaClient } from '../../src/db/prisma.js';
import { PrismaImportRepository } from '../../src/modules/import/repository.js';
import type { DraftDocument } from '../../src/modules/import/draft.js';

const databaseUrl = process.env.TEST_DATABASE_URL;

it.skipIf(!databaseUrl)('stale_draft_edit_is_rejected_after_a_newer_save', async () => {
  const prisma = createPrismaClient(databaseUrl!);
  const repository = new PrismaImportRepository(prisma);
  const draftId = randomUUID();
  const document: DraftDocument = {
    draftId,
    fileHash: 'f'.repeat(64),
    format: 'json',
    scope: {
      weekStart: '2026-11-23',
      mode: 'partial_dates',
      areas: [{ groupCode: 'TEST-EDIT', date: '2026-11-26' }],
      confirmedEmptyAreas: [],
    },
    globalIssues: [],
    items: [],
  };

  try {
    await repository.createDraft(document, 'test.json', new TextEncoder().encode('{}'));
    expect(await repository.saveDraft(document, [], 0)).toBe('READY');
    await expect(repository.saveDraft(document, [], 0)).rejects.toThrow(/changed since it was opened/i);
  } finally {
    await prisma.scheduleImport.deleteMany({ where: { id: draftId } });
    await prisma.$disconnect();
  }
});
