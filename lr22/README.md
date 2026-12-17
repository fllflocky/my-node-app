# ЛР22 — подключение к MySQL и работа с БД

Группа: **ББМО-01-23**, студент: **Шингель Милана** (вариант 22).

Стек: Node.js + `mysql2` + Koa.js. Настройки подключения берутся из `.env` (файл не коммитится).

## 1. Подготовка БД

БД и пользователь создаются отдельно (не root в приложении):

```bash
# от имени root
mysql -uroot -p < setup-db.sql
```

`.env` (пример — `.env.example`):

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=student
DB_PASSWORD=ваш_пароль
DB_NAME=bbmo_01_23
GROUP_CODE=ББМО-01-23
PORT=3000
```

Скриншот `.env` без пароля:

```bash
# Git Bash
sed -E 's/(DB_PASSWORD=).*/\1***/' .env

# PowerShell
Get-Content .env | ForEach-Object { if ($_ -match 'DB_PASSWORD=') { 'DB_PASSWORD=***' } else { $_ } }
```

## 2. Запуск заданий

```bash
cd D:/гит/my-node-app/lr22
npm install

# Задание 1 — одиночное соединение и пул
npm run connect
npm run connect -- --wrong-password      # демо ошибки ER_ACCESS_DENIED_ERROR

# Задание 2 — CREATE TABLE / CRUD / SQL-инъекция
npm run crud

# Задание 3 — ошибки, пул, 100000 записей, stream, транзакции
npm run errors

# Задание 4 — StudentDAO (валидация, пагинация, фильтры, поиск, статистика)
npm run dao

# Задание 5 — REST API
npm run migrate          # применить миграции
npm run migrate:rollback # откатить последнюю миграцию
npm start                # сервер на http://localhost:3000
```

## 3. REST API (задание 5)

| Метод | Путь | Описание |
| --- | --- | --- |
| GET | `/api/students?limit=3&offset=0` | список с пагинацией |
| GET | `/api/students/stats` | статистика |
| POST | `/api/students` | создание |
| PUT | `/api/students/:id` | обновление |
| DELETE | `/api/students/:id` | удаление |
| POST | `/api/students/batch` | массовое создание в транзакции |
| GET | `/api/groups` | список групп |
| POST | `/api/groups` | создание группы |
| GET | `/api/groups/:id/students` | студенты группы |
| GET | `/api/cache/stats` | статистика кэша (TTL 60 c) |
| GET | `/api/metrics` | метрики БД |

Примеры (Git Bash / PowerShell). Команды выполняются из папки `lr22` — либо используйте
абсолютный путь к JSON-файлу. **Не вставляйте кириллицу прямо в `-d`**: консоль Windows
отправляет её в CP1251, и валидация корректно отвергает `group_name` («испорченный» `ББМО-01-23`).
Готовые JSON-файлы уже сохранены в UTF-8 в папке `examples/`:

```bash
curl "http://localhost:3000/api/students?limit=3"
curl -X POST http://localhost:3000/api/students/batch \
  -H "Content-Type: application/json" \
  --data-binary @examples/batch.json

# Откат транзакции: дублируем id
curl -X POST http://localhost:3000/api/students/batch \
  -H "Content-Type: application/json" \
  --data-binary @examples/batch-duplicate.json

curl http://localhost:3000/api/students/stats
curl http://localhost:3000/api/metrics
curl http://localhost:3000/api/cache/stats
```

## 4. Что снимать на скриншоты

Полный чеклист и готовые команды — в [SCREENSHOTS.md](SCREENSHOTS.md).

## 5. Структура проекта

```
lr22/
├── config/            # env.js, db.js — конфигурация БД и .env
├── middleware/        # db.js (ctx.db), errors.js, логирование SQL в db.js
├── migrations/        # 001_create_students.sql, 002_create_groups.sql, migrate.js
├── models/            # StudentDAO, studentModel, groupModel (SQL инкапсулирован)
├── services/          # бизнес-логика, кэш, метрики
├── controllers/       # обработчики HTTP
├── routes/            # маршруты /api/...
├── mysql-connect.js   # задание 1
├── mysql-crud.js      # задание 2
├── mysql-errors.js    # задание 3
├── mysql-dao.js       # задание 4
├── server.js          # задание 5
├── setup-db.sql       # создание БД и пользователя
└── package.json
```
