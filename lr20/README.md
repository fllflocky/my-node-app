# Лабораторная работа №20

Исследование методов управления маршрутами с использованием объекта HTTP Request.

- Группа: ББМО-01-23
- Вариант: 22
- Студент: Шингель Милана

## Задание 1 — простой HTTP сервер
```bash
cd /d/гит/my-node-app/lr20
node http-server.js
```
Проверка: `http://localhost:3000/`, `/about`, `/unknown`

## Задание 2 — заголовки
```bash
node headers.js
curl http://localhost:3000/headers
curl -H "User-Agent: MyBrowser/1.0" http://localhost:3000/headers
curl -I http://localhost:3000/headers/set
curl http://localhost:3000/headers/check
```

## Задание 3 — чтение тела запроса
```bash
node body.js
curl -X POST http://localhost:3000/echo -H "Content-Type: application/json" -d '{"message":"Hello"}'
curl -X POST http://localhost:3000/echo -H "Content-Type: text/plain" -d "Hello, world!"
curl -X POST http://localhost:3000/form -d "name=Иван&group=ББМО-01-23"
```
Для 413 можно отправить большой файл (>1MB).

## Задание 4 — маршрутизация REST
```bash
node routing.js
curl http://localhost:3000/api/students
curl "http://localhost:3000/api/students?group=ББМО-01-23"
curl http://localhost:3000/api/students/1
curl -X POST http://localhost:3000/api/students -H "Content-Type: application/json" -d '{"name":"Петр","group":"ББМО-01-23"}'
curl -X PUT http://localhost:3000/api/students/1 -H "Content-Type: application/json" -d '{"name":"Иван Иванов"}'
curl -X DELETE http://localhost:3000/api/students/1
curl -X PATCH http://localhost:3000/api/students/1
```

## Задание 5 — middleware, статика, кэш, HTTPS, стриминг
```bash
node http-advanced.js
curl http://localhost:3000/static/index.html
curl -I http://localhost:3000/static/style.css
curl -I http://localhost:3000/static/style.css -H "If-None-Match: \"<etag из прошлого ответа>\""
curl http://localhost:3000/static/../http-server.js
curl http://localhost:3000/stream -o big-file.txt
curl -k https://localhost:3443/
curl http://localhost:3000/metrics
cat access.log
```

Сертификаты для HTTPS лежат в `cert/` (самоподписанные). `node_modules` в `.gitignore` не нужен (зависимостей нет).