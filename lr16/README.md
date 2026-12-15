# Лабораторная работа №16

Исследование методов создания простого сервера с использованием фреймворка Express.js.

- Вариант: 22
- Группа: ББМО-01-23
- Студент: Шингель Милана
- Контакты (демонстрационные): `m.shingel@example.com`, `@milana_shingel_lab`

## Установка

```bash
cd /d/гит/my-node-app/lr16
npm install
```

## Запуск заданий

Каждое задание — отдельный файл. Порт по умолчанию `3000`, запускать по одному:

```bash
node task1.js
node task2.js
node task3.js
node task4.js
node task5.js
```

Если порт 3000 занят, можно запустить на другом порте:

```bash
PORT=3001 node task1.js
```

## Задание 1

Открыть в браузере:

```text
http://localhost:3000/
http://localhost:3000/about
http://localhost:3000/contacts
```

На главной странице — заголовок ЛР, группа, дата/время, приветствие и список маршрутов.

## Задание 2

```bash
curl http://localhost:3000/api/books
curl http://localhost:3000/api/books/1
curl http://localhost:3000/api/books/search?author=%D0%A2%D0%BE%D0%BB%D1%81%D1%82%D0%BE%D0%B9

curl -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Мастер и Маргарита","author":"Булгаков","year":1967}'

curl -X PUT http://localhost:3000/api/books/1 \
  -H "Content-Type: application/json" \
  -d '{"title":"Новое название","year":2024}'

curl -X DELETE http://localhost:3000/api/books/2
```

## Задание 3

```bash
curl http://localhost:3000/
curl http://localhost:3000/books
curl http://localhost:3000/error
curl http://localhost:3000/async-error
```

В окне сервера видны логи вида:

```text
[2024-01-15 14:30:25] GET /books 200 - 15ms (окончание 2024-01-15 14:30:25)
```

Заголовки ограничения скорости: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.

## Задание 4

```bash
curl "http://localhost:3000/api/books?author=%D0%A2%D0%BE%D0%BB%D1%81%D1%82%D0%BE%D0%B9"
curl "http://localhost:3000/api/books?yearFrom=1800&yearTo=1900"
curl "http://localhost:3000/api/books?limit=2&page=2"
curl "http://localhost:3000/api/books?sort=-year"
curl "http://localhost:3000/api/books?search=%D0%B2%D0%BE%D0%B9%D0%BD%D0%B0"
curl http://localhost:3000/api/books/stats
```

Все операции записываются в `lr16/operations.log`.

## Задание 5

### 1. Регистрация и вход

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"1234","name":"Милана","role":"admin"}'

curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"1234"}'
```

Скопируйте полученный `token` и используйте его так:

```bash
TOKEN="вставьте_токен_сюда"

curl http://localhost:3000/api/books -H "Authorization: Bearer $TOKEN"
curl "http://localhost:3000/api/books?limit=5&sort=title" -H "Authorization: Bearer $TOKEN"
curl http://localhost:3000/api/books/1 -H "Authorization: Bearer $TOKEN"
curl "http://localhost:3000/api/books/recommendations?genre=%D1%80%D0%BE%D0%BC%D0%B0%D0%BD" -H "Authorization: Bearer $TOKEN"
curl http://localhost:3000/api/books/available -H "Authorization: Bearer $TOKEN"
```

Документация Swagger: `http://localhost:3000/api-docs`.

## Фиксация изменений

```bash
cd /d/гит/my-node-app
git add lr16
git commit -m "Add lab 16 Express.js tasks"
git push
```
