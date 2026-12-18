# ЛР24 — методы создания REST API (MongoDB + Koa.js)

Группа: **ББМО-01-23**.

Полноценный REST API (задания 1–5): Koa.js + MongoDB (native driver), MVC-структура,
валидация Joi, пагинация/фильтрация/сортировка/поиск, JWT-аутентификация и роли,
Swagger, тесты (Jest + supertest + mongodb-memory-server), метрики, healthcheck,
WebSocket-уведомления, Docker, CI (GitHub Actions).

## Структура

```text
lr24/
  src/
    app.js server.js
    config/        env.js db.js
    models/        userModel.js
    services/      userService.js authService.js mailer.js
    controllers/   userController.js authController.js healthController.js
    middleware/    db.js error.js logger.js validate.js auth.js rateLimit.js groupHeader.js
    routes/        index.js users.js auth.js admin.js
    docs/          swagger.js
    utils/         errors.js validation.js metrics.js sanitize.js
  tests/           unit/ integration/ helpers.js
  scripts/         migrate.js seed.js
  .github/workflows/ci.yml
  Dockerfile docker-compose.yml
  .env.example
```

## Запуск (локально)

Требуется MongoDB (replica set не обязателен для CRUD; в проекте используется существующий
локальный MongoDB из ЛР23: `mongodb://student:password@localhost:27017/bbmo_01_23`).

```bash
cd lr24
cp .env.example .env   # при необходимости поправить MONGODB_URI
npm install
npm run start
```

Сервер: `http://localhost:3000`  
Swagger UI: `http://localhost:3000/api-docs`  
Health: `http://localhost:3000/health`  
Metrics (Prometheus): `http://localhost:3000/metrics`  
WebSocket: `ws://localhost:3000/ws`

## Проверка API (curl)

> В Git Bash для русских букв в query используйте URL-кодирование (`%D0%98%D0%B2%D0%B0%D0%BD`).

```bash
# health / метрики
curl http://localhost:3000/health
curl http://localhost:3000/metrics

# регистрация / вход (JWT)
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Иван Иванов","email":"ivan@example.com","password":"secret123","group_name":"ББМО-01-23","age":20,"course":2}'

curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ivan@example.com","password":"secret123"}'

# список / пагинация / фильтр / сортировка
curl "http://localhost:3000/api/users?page=1&limit=5&sort=-age"
curl "http://localhost:3000/api/users?group_name=%D0%91%D0%91%D0%9C%D0%9E-01-23&course=2"

# поиск / статистика / экспорт
curl "http://localhost:3000/api/users/search?q=%D0%98%D0%B2%D0%B0%D0%BD"
curl http://localhost:3000/api/users/stats
curl -o users.csv "http://localhost:3000/api/users/export?format=csv"

# создание (нужен Bearer token из login/register)
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"name":"Петр Петров","email":"petr@example.com","group_name":"ББМО-01-23","age":21,"course":2}'

# ошибки: валидация (400), дубль email (409), не найдено (404), нет токена (401), нет роли (403)
curl -i -X POST http://localhost:3000/api/users -H "Content-Type: application/json" -d '{"name":"П","email":"bad"}'
```

## Тесты

```bash
cd lr24
npm test
npm run test:coverage
```

Тесты используют `mongodb-memory-server` (реальная MongoDB в памяти, без внешнего сервиса).

## Docker

```bash
cd lr24
docker compose up --build
```

Поднимет `mongo:7` и API на `http://localhost:3000`.

## Что снимать для отчёта (скриншоты — в комментарий проекта, папку не создавать)

- Задание 1: структура, запуск сервера, GET/POST /api/users, ошибка валидации, 404, заголовок `X-Group`.
- Задание 2: папки models/services/controllers, логи [SERVICE]/[MODEL], middleware, Joi-ошибка, проверка уникальности email.
- Задание 3: пагинация/фильтрация/сортировка, поиск, ошибка query-параметров, `/api/users/stats`, экспорт CSV.
- Задание 4: регистрация/логин (JWT), защищённый запрос, 401 без токена, 403 (роль), refresh, пароль-хэш в БД, rate limit, логи входа.
- Задание 5: структура, Swagger UI (`/api-docs`), `/health`, `/metrics`, `npm test` + coverage, CI workflow, `docker compose up`, WebSocket событие.
