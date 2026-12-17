# Скриншоты для ЛР22

Скриншоты прикладываются к комментарию проекта. Папка для них не нужна — здесь только чеклист, что и как снимать, по заданиям.

## Задание 1 — mysql-connect.js

```bash
npm run connect
npm run connect -- --wrong-password
sed -E 's/(DB_PASSWORD=).*/\1***/' .env
```

Снять:
1. успешное одиночное подключение (`Версия MySQL`, `Текущая БД`, `Пользователь`);
2. успешное подключение через пул (`Пул создан (лимит: 10)`);
3. ошибку подключения с неверным паролем (`ER_ACCESS_DENIED_ERROR`);
4. содержимое `.env` без пароля (пароль закрыт на `***`).

## Задание 2 — mysql-crud.js

```bash
npm run crud
```

Снять:
1. создание таблицы `students`;
2. `INSERT` с `insertId` и `affectedRows`;
3. `SELECT` с фильтром по `ББМО-01-23` и сортировкой по `grade`;
4. `UPDATE` с разницей `affectedRows` и `changedRows`;
5. `DELETE`;
6. демонстрацию SQL-инъекции и защиту плейсхолдерами.

## Задание 3 — mysql-errors.js

```bash
npm run errors
```

Снять:
1. каждую категорию ошибки (`ECONNREFUSED`, `ER_ACCESS_DENIED_ERROR`, `ER_PARSE_ERROR`, `ER_DUP_ENTRY`, `ER_BAD_NULL_ERROR`, `ER_NO_REFERENCED_ROW`);
2. обработку ошибок пула (`PROTOCOL_CONNECTION_LOST` → пересоздание);
3. потоковое чтение 100000 записей (`10%`, `50%`, `100%`);
4. сравнение памяти `SELECT` целиком vs `.stream()`;
5. успешную транзакцию (COMMIT);
6. откат транзакции (ROLLBACK) и `connection.release()`.

## Задание 4 — mysql-dao.js

```bash
npm run dao
```

Снять:
1. структуру класса `StudentDAO` (`models/StudentDAO.js`);
2. создание с валидацией (успех + две ошибки);
3. пагинацию (`Всего`, `Страница`, строки);
4. фильтры по группе/курсу и диапазону оценок;
5. поиск `search('Иван')`;
6. статистику (средний балл, min/max, по группам и курсам).

## Задание 5 — REST API

```bash
npm run migrate
npm start

curl "http://localhost:3000/api/students?limit=3"
curl -X POST http://localhost:3000/api/students/batch \
  -H "Content-Type: application/json" \
  --data-binary @examples/batch.json
curl -X POST http://localhost:3000/api/students/batch \
  -H "Content-Type: application/json" \
  --data-binary @examples/batch-duplicate.json
curl http://localhost:3000/api/students/stats
curl http://localhost:3000/api/metrics
curl http://localhost:3000/api/cache/stats
# повторить GET /api/students ещё раз — попадание в кэш
```

Команды выполняются из папки `lr22` (иначе `@examples/batch.json` не найдётся; можно
указать абсолютный путь). Кириллицу в `curl` лучше не вставлять вручную: Windows-консоль
кодирует её в CP1251, поэтому `group_name` приходит «испорченным» и валидация возвращает
`VALIDATION_ERROR`. Файлы в `examples/` уже в UTF-8 — используются через `--data-binary @file`.

Снять:
1. структуру проекта (`find . -maxdepth 2 -type d`);
2. запуск сервера (`Пул MySQL создан`, `Миграции применены: 2`, порт 3000, группа);
3. `GET /api/students` с пагинацией;
4. `POST /api/students/batch` — `transaction: committed`;
5. откат транзакции при дубликате `id` — `409 Conflict`;
6. `GET /api/students/stats`;
7. `GET /api/metrics`;
8. логи SQL-запросов в консоли сервера (с префиксом `[ББМО-01-23]`);
9. миграции (`npm run migrate`, `npm run migrate:rollback`);
10. статистику кэша (`hits` растёт при повторном GET).

### Как сделать скриншот в Windows

- `Win + Shift + S` — выделить область, вставить в Paint/Word.
- Или `Win + PrtScn` — весь экран, затем вставить в файл.

Имена файлов можно делать так: `task1-connect.png`, `task2-crud.png`, `task3-errors.png`, `task4-dao.png`, `task5-api.png`.
