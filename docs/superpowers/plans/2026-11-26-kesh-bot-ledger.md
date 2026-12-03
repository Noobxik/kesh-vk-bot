# Execution ledger — VK bot «КЭШ»

## Setup

- Starting state: repository has no commits; `AGENT_START.md` and `docs/` are supplied, untracked project instructions. No application code or package manifest exists.
- Work is on branch `codex/kesh-bot-mvp`; the supplied files were left intact.
- Ruling: use the current checkout on a new Codex branch because a linked worktree cannot safely inherit the uncommitted project brief without first creating a baseline commit. Cost if wrong: this provides less filesystem isolation than a linked worktree.
- Stack confirmed from project documents: Node.js + TypeScript, Fastify, PostgreSQL + Prisma, SheetJS CE 0.20.3 for XLSX, Vitest, and Docker Compose. The installed Node runtime is v24.22.0; package compatibility will include supported Node LTS lines.
- Ruling: replace ExcelJS with SheetJS CE because ExcelJS fails on the provided workbook's namespaced app metadata and then rejects overlapping merges. SheetJS preserved all 4,260 merge ranges and parsed the workbook. Cost if wrong: different type/merge semantics; focused fixtures and a read of the actual workbook now cover these cases.
- Input review: the XLSX workbook contains 4,260 merged ranges and overlapping group headers (`C1:E1` / `C1:T1`), plus the examples `N5:N6`, `L10:L14`, and `N9:N14` called out in the architecture. The JSON opens and contains 90 records (20 Wednesday, 30 Thursday, 30 Friday, 10 Saturday); values are shifted in some rows and Saturday records 5–9 contain historical 1899 date strings. The samples will not be treated as equivalent schedules or copied into fixtures.

## Tasks

- Task 1 — project foundation: complete. `npm test -- tests/unit/env.test.ts tests/unit/health.test.ts` passed (2 tests); `npm run build` passed; `docker compose config` passed; `npm audit --omit=dev` reports 0 vulnerabilities after compatible transitive overrides.
- Environment limitation: Docker CLI is installed, but Docker Engine is not running and no local PostgreSQL CLI is installed, so a real PostgreSQL integration run is not currently available.
- Task 2 — user registration and group binding: implementation and migration present; mock-backed unit test passes. PostgreSQL integration test is skipped because Docker Engine/local PostgreSQL is unavailable.
- Task 3 — schedule model and reads: implementation and unit tests present; PostgreSQL read/coverage integration test is unavailable for the same environment reason.
- Task 4 — XLSX parser: complete. Four parser tests pass; actual workbook yielded 123 groups, 2,142 source-linked lessons, preserved the required merged ranges, and surfaced 24 blocking ambiguous subgroup slots.
- Task 5 — JSON parser and issue report: complete. Three parser/validator tests pass; actual JSON yielded all 90 source items, 30 normalized entries, and blocking issues documented in `docs/IMPORT-VALIDATION.md`.
- Task 6 — import drafts and operator CLI: implemented with immutable source-linked edit documents, explicit resolutions, preview/publish tokens, source archive export, a 20 MiB limit, and per-file issue counts. Draft-row locking and exported `editVersion` reject stale or concurrent edits. Unit coverage passes; PostgreSQL command walkthrough is unavailable.
- Task 7 — schedule comparison: implemented with unit coverage for field changes, safe moves, duplicates, unknown values, and out-of-scope data.
- Task 8 — atomic publication/outbox: transaction and locking implementation present. Import fingerprints include resolved content; edits and publication serialize on the draft row; preview tokens bind both draft content and a repeatable-read schedule snapshot. PostgreSQL rollback/idempotency integration tests remain to be written and run.
- Task 9 — notification delivery: renderer, durable queue, retries, leases, and recipient rechecks implemented with unit coverage. PostgreSQL queue tests and a real VK send are unavailable.
- Task 10 — Callback API and bot commands: callback, idempotent event intake, command routing, and replies implemented with unit coverage. VK event repository integration test is present but skipped without `TEST_DATABASE_URL`; VK community is not connected.
- Task 11 — offline end-to-end path and operations docs: parser → diff → notification renderer → fake sender and invalid-import blocking are covered. A full DB-backed run and local server startup remain unverified.
- Review fixes: VK API calls now have a 20-second timeout; notification moves trigger when either prior or destination date was covered; VK events for one user are serialized by database sequence and advisory lock; original files are archived and hash-checked; Compose binds PostgreSQL to loopback and requires an explicit password.

## Verification after implementation

- `npm test`: 36 passed, 3 skipped (the PostgreSQL-gated user, event-order, and stale-draft tests).
- `npm run build`: passed.
- `npm run prisma:generate` and `npx prisma validate --config prisma7.config.ts`: passed.
- `docker compose --env-file .env.example config --quiet`: passed.
- `npm audit --omit=dev`: 0 vulnerabilities.
- `npm run import -- help`: passed and shows the import/export/preview/publish commands.
- The Docker CLI is installed, but `docker info` cannot connect to the Docker Engine named pipe. No database migration or live PostgreSQL behavior was claimed as verified.

## 2026-11-28: обновления расписания и уведомления

- Проверки запускаются на отдельной временной PostgreSQL-базе на сервере, не на базе пользователей
- `tests/integration/publish.test.ts` проверяет первую загрузку без уведомления, изменение преподавателя, времени и кабинета, отмену занятия, очередь только подписанному пользователю, работу обработчика с подменённой отправкой, повторную загрузку, возврат старого файла, устаревший предпросмотр и откат версии при ошибке создания уведомления
- `tests/integration/admin-upload.test.ts` проверяет загрузку XLSX через HTTP админки, замену расписания, отсутствие повторного уведомления, сохранение дня без подтверждения пустоты и отмену последнего занятия после подтверждения
- Подтверждённые пустые дни учитываются только там, где в книге есть заголовок дня Пустые или отсутствующие данные без подтверждения не удаляют старые занятия
- Реальный VK для этих тестов не использовался; исходящее уведомление подменяется тестовым отправителем
- Tasks 12–13 — deferred by the project plan.
