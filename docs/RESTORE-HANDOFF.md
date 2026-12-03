# Восстановление базы из переносимого комплекта

Снимок `source-data/kesh-db-2026-12-03.dump` содержит рабочие данные на 3 декабря 2026 года. Он включает VK ID, пользовательские настройки, расписания и исходные файлы. Храните и передавайте его приватно

Восстанавливайте только в новую пустую базу. Пример для локального PostgreSQL из `compose.yaml`, после создания `.env` и `docker compose up -d db`:

```text
docker compose exec -T db createdb -U kesh kesh_restore
docker compose cp source-data/kesh-db-2026-12-03.dump db:/tmp/kesh-restore.dump
docker compose exec -T db pg_restore -U kesh -d kesh_restore --no-owner --no-acl /tmp/kesh-restore.dump
```

Если имя пользователя PostgreSQL отличается от `kesh`, замените его в командах. После восстановления укажите базу `kesh_restore` в `DATABASE_URL` файла `.env`, выполните `npm run prisma:generate`, затем `npm run db:migrate` и запустите приложение. Снимок не включает содержимое `.env` или токен VK

Не используйте эти команды поверх работающей базы и не подключайте тестовый экземпляр к настоящему сообществу VK без понимания последствий. Для интеграционных тестов используйте другую пустую базу, а не восстановленную пользовательскую
