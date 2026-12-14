# Лабораторная работа №15
## Исследование методов создания простого сервера с использованием фреймворка Koa.js

- Вариант: 22
- Группа: 478

## Установка зависимостей

```bash
cd lr15
npm install
```

## Запуск заданий

Каждое задание — отдельный файл. Запускать по одному (порт 3000):

```bash
node task1.js
node task2.js
node task3.js
node task4.js
node task5.js
```

## Что реализовано

- `task1.js` — простой HTTP-сервер Koa, HTML-страница с названием ЛР, группой, датой/временем.
- `task2.js` — REST API `/api/users` (GET, POST, PUT, DELETE) с обработкой ошибок 400/404.
- `task3.js` — middleware: логирование запросов, обработка ошибок, авторизация (`/protected`, `/error`).
- `task4.js` — API `/students` с фильтрацией по группе, CRUD, валидацией.
- `task5.js` — полноценное API `/students`: генерация 50 студентов (на основе группы 478), пагинация (`limit`, `offset`), сортировка (`sort`), поиск (`search`), CRUD и валидация.

## Примеры запросов (PowerShell / curl)

```bash
# Task 2
curl http://localhost:3000/api/users
curl -X POST http://localhost:3000/api/users -H "Content-Type: application/json" -d "{\"name\":\"Сидоров Сидор\",\"group\":\"478\"}"

# Task 3
curl http://localhost:3000/protected
curl http://localhost:3000/protected -H "Authorization: Bearer token"
curl http://localhost:3000/error

# Task 5
curl "http://localhost:3000/students?limit=10&offset=0&sort=name&search=Ан"
```
