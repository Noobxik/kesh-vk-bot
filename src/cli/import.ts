import 'dotenv/config';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig } from '../config/env.js';
import { createPrismaClient } from '../db/prisma.js';
import { createImportService, MAX_IMPORT_FILE_BYTES } from '../modules/import/service.js';
import type { ImportScope } from '../modules/schedule/model.js';

type ParsedArgs = { command: string; values: Map<string, string[]> };

async function main(argv: string[]): Promise<void> {
  const args = parseArgs(argv);
  if (args.command === 'help' || args.command === '--help' || args.command === '-h') {
    printHelp();
    return;
  }

  const config = loadConfig(process.env);
  const prisma = createPrismaClient(config.databaseUrl);
  const imports = createImportService(prisma);
  try {
    switch (args.command) {
      case 'prepare': {
        const filePath = required(args, 'file');
        const weekStart = required(args, 'week-start');
        const format = required(args, 'format');
        if (format !== 'xlsx' && format !== 'json') throw new Error('--format must be xlsx or json.');
        const mode = required(args, 'mode');
        if (mode !== 'full_week' && mode !== 'partial_dates') throw new Error('--mode must be full_week or partial_dates.');
        const areas = values(args, 'area').map(parseArea);
        const confirmedEmptyAreas = values(args, 'confirmed-empty').map(parseArea);
        const scope: ImportScope = { weekStart, mode, areas, confirmedEmptyAreas };
        const fileInfo = await stat(filePath);
        if (!fileInfo.isFile()) throw new Error('--file must point to a regular file.');
        if (fileInfo.size === 0) throw new Error('Import file is empty.');
        if (fileInfo.size > MAX_IMPORT_FILE_BYTES) {
          throw new Error(`Import file exceeds the ${MAX_IMPORT_FILE_BYTES / (1024 * 1024)} MiB limit.`);
        }
        const bytes = new Uint8Array(await readFile(filePath));
        const result = await imports.prepareImport(bytes, format, filePath, scope);
        const draft = await imports.exportDraft(result.draftId);
        console.log(JSON.stringify({
          draftId: result.draftId,
          sourceFile: filePath,
          sourceItems: draft.items.length,
          parsedLessons: draft.items.reduce((total, item) => total + item.parsed.length, 0),
          problematicItems: draft.items.filter((item) => item.issues.some((issue) => issue.blocking)).length,
          groups: new Set(scope.areas.map((area) => area.groupCode)).size,
          areas: scope.areas.length,
          scope,
          blockingIssues: result.issues.filter((issue) => issue.blocking).length,
          issues: result.issues,
        }, null, 2));
        break;
      }
      case 'export-draft': {
        const draftId = required(args, 'draft');
        const outputPath = required(args, 'output');
        const document = await imports.exportDraft(draftId);
        await writeFile(outputPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
        console.log(`Draft ${draftId} exported to ${outputPath}.`);
        break;
      }
      case 'export-source': {
        const draftId = required(args, 'draft');
        const outputPath = required(args, 'output');
        await writeFile(outputPath, await imports.exportSourceFile(draftId));
        console.log(`Original source for draft ${draftId} exported to ${outputPath}.`);
        break;
      }
      case 'apply-draft': {
        const draftId = required(args, 'draft');
        const inputPath = required(args, 'file');
        const edited = JSON.parse(await readFile(inputPath, 'utf8')) as unknown;
        const result = await imports.applyDraftEdits(draftId, edited);
        console.log(JSON.stringify({ draftId, status: result.status, issues: result.issues }, null, 2));
        break;
      }
      case 'preview': {
        const draftId = required(args, 'draft');
        const result = await imports.previewImport(draftId);
        console.log(JSON.stringify({ draftId, ...result }, null, 2));
        break;
      }
      case 'publish': {
        const draftId = required(args, 'draft');
        const previewToken = required(args, 'preview-token');
        const result = await imports.publishImport(draftId, previewToken);
        console.log(JSON.stringify({ draftId, ...result }, null, 2));
        break;
      }
      default:
        throw new Error(`Unknown import command: ${args.command}\n\nRun "npm run import -- help" for usage.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

function parseArgs(argv: string[]): ParsedArgs {
  const command = argv[0] ?? 'help';
  const values = new Map<string, string[]>();
  for (let index = 1; index < argv.length; index++) {
    const token = argv[index];
    if (!token?.startsWith('--')) throw new Error(`Unexpected argument: ${token ?? ''}`);
    const key = token.slice(2);
    const value = argv[index + 1];
    if (!value || value.startsWith('--')) throw new Error(`Option --${key} requires a value.`);
    const list = values.get(key) ?? [];
    list.push(value);
    values.set(key, list);
    index++;
  }
  return { command, values };
}

function required(args: ParsedArgs, name: string): string {
  const found = args.values.get(name);
  if (!found?.[0]) throw new Error(`Missing required option --${name}.`);
  if (found.length > 1 && !['area', 'confirmed-empty'].includes(name)) {
    throw new Error(`Option --${name} may only be provided once.`);
  }
  return found[0];
}

function values(args: ParsedArgs, name: string): string[] {
  return args.values.get(name) ?? [];
}

function parseArea(value: string): { groupCode: string; date: string } {
  const separator = value.lastIndexOf(':');
  const groupCode = value.slice(0, separator).trim();
  const date = value.slice(separator + 1).trim();
  if (separator < 1 || !groupCode || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Area must use GROUP:YYYY-MM-DD, got: ${value}`);
  }
  return { groupCode, date };
}

function printHelp(): void {
  console.log(`VK bot import commands:

  npm run import -- prepare --file <path> --format <xlsx|json> --week-start YYYY-MM-DD --mode <full_week|partial_dates> --area GROUP:YYYY-MM-DD [--area GROUP:YYYY-MM-DD] [--confirmed-empty GROUP:YYYY-MM-DD]
  npm run import -- export-draft --draft <id> --output <path>
  npm run import -- export-source --draft <id> --output <path>
  npm run import -- apply-draft --draft <id> --file <edited-draft.json>
  npm run import -- preview --draft <id>
  npm run import -- publish --draft <id> --preview-token <token-from-preview>

Use one --area for each complete group/date being replaced. A full_week scope needs all seven dates for every selected group. A group/date with no lessons also needs --confirmed-empty.`);
}

const isDirectExecution = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectExecution) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
