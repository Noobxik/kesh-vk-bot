# VK-бот «КЭШ»

MVP показывает расписание учебной группы, принимает расписания XLSX/JSON в черновик, сравнивает версии и отправляет подтвержденные изменения через VK.

Для продолжения работы на другом компьютере начните с [HANDOFF.md](HANDOFF.md) и [AGENTS.md](AGENTS.md). В переносимый архив отдельно включены исходные примеры и снимок базы в `source-data/`; они исключены из Git, потому что содержат данные расписания и пользователей.

## Быстрый запуск

Нужны Node.js 24.11+ и Docker Compose.

```powershell
Copy-Item .env.example .env
# Replace `replace-me` in POSTGRES_PASSWORD and DATABASE_URL with the same unique password.
docker compose up -d db
npm ci
npm run prisma:generate
npm run db:migrate
npm run dev
```

Сервер по умолчанию слушает `http://localhost:3000/health`. Для приема VK Callback API и фоновой обработки сообщений и уведомлений заполните параметры VK в `.env`, установите `VK_ENABLED=true`, затем запустите в отдельном терминале:

```powershell
npm run worker
```

Настройка импорта и Callback API описана в [руководстве по эксплуатации](docs/OPERATIONS.md). Архитектурные решения, включая ограничения исходных расписаний, собраны в [архитектуре](docs/ARCHITECTURE.md).

## Разработка

```powershell
npm test
npm run build
```

Реальные данные из исходных файлов не находятся в тестовых фикстурах. Отчет об их проверке содержит только сводные количества и адреса ячеек: [IMPORT-VALIDATION.md](docs/IMPORT-VALIDATION.md).
