# ЛР23 — работа с MongoDB средствами Node.js

Группа: **ББМО-01-23**, студент: **Шингель Милана** (вариант 22).

Стек: Node.js + официальный драйвер `mongodb` + Koa.js + WebSocket (`ws`).
Настройки подключения берутся из `.env` (файл не коммитится).

## 1. Подготовка MongoDB

По методичке: `mongodb://student:password@localhost:27017/bbmo_01_23`, база создаётся лениво
при первой вставке. Для задания 4 нужен реплика-сет `rs0` (иначе транзакции не работают).

Портативный MongoDB распакован в
`C:/Users/23072/AppData/Local/Temp/opencode/mongodb/mongodb-win32-x86_64-windows-7.0.14/bin`.
`mongod.exe` **не в `PATH`**, поэтому указываем полный путь (иначе `bash: mongod.exe: command not found`).
При авторизации вместе с реплика-сетом MongoDB требует `--keyFile`:

```bash
"/c/Users/23072/AppData/Local/Temp/opencode/mongodb/mongodb-win32-x86_64-windows-7.0.14/bin/mongod.exe" \
  --dbpath "C:/Users/23072/AppData/Local/Temp/opencode/mongodb-data" \
  --replSet rs0 --port 27017 --bind_ip 127.0.0.1,::1 \
  --keyFile "C:/Users/23072/AppData/Local/Temp/opencode/mongodb-keyfile" \
  --logpath "C:/Users/23072/AppData/Local/Temp/opencode/mongod-auth.log" --logappend
```

Инстанс уже запущен отдельным процессом. Если нужно поднять заново — сначала остановите прежний
(в PowerShell: `Stop-Process -Id <pid> -Force`), иначе будет ошибка занятого порта или блокировки БД.

В архиве нет `mongosh`, поэтому реплика-сет и пользователь созданы через драйвер `mongodb`.
Эквивалентные команды для `mongosh`:

```javascript
rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: '127.0.0.1:27017' }] })
use bbmo_01_23
db.createUser({
  user: 'student',
  pwd: 'password',
  roles: [
    { role: 'readWrite', db: 'bbmo_01_23' },
    { role: 'dbAdmin', db: 'bbmo_01_23' },
    { role: 'clusterMonitor', db: 'admin' }
  ]
})
```

`.env` (пример — `.env.example`):

```env
MONGODB_URI=mongodb://student:password@localhost:27017/bbmo_01_23
DB_NAME=bbmo_01_23
GROUP_CODE=ББМО-01-23
PORT=3000
WS_PORT=3001
```

## 2. Запуск заданий

```bash
cd D:/гит/my-node-app/lr23
npm install

# Задание 1 — подключение, информация о сервере, heartbeat
npm run connect
npm run connect -- --wrong-uri    # демо ошибки аутентификации

# Задание 2 — CRUD, индекс по group_name
npm run crud

# Задание 3 — курсоры, 1 000 000 документов, агрегации, индексы, текстовый поиск
npm run advanced

# Задание 4 — реплика-сет, транзакции, Change Streams, Read Preference
npm run transactions

# Задание 5 — REST API + WebSocket
npm start
```

## 3. REST API (задание 5)

| Метод | Путь | Описание |
| --- | --- | --- |
| GET | `/api/students?limit=3&offset=0` | список с пагинацией |
| GET | `/api/students/:id` | один документ по ObjectId |
| POST | `/api/students` | создание с валидацией |
| PUT | `/api/students/:id` | обновление через `$set` |
| DELETE | `/api/students/:id` | удаление |
| GET | `/api/students/stats` | агрегация (средний балл, по группам) |
| GET | `/api/students/search?q=Иван` | текстовый поиск с релевантностью |
| POST | `/api/students/batch` | массовая вставка в транзакции |
| GET | `/api/groups` | группы |
| POST | `/api/groups` | создание группы |
| GET | `/api/metrics` | метрики: запросы, среднее время, ошибки, кэш |

Примеры (выполняются из папки `lr23`; для кириллицы в `curl` используйте готовые
UTF-8 JSON-файлы из `examples/` — консоль Windows иначе кодирует текст в CP1251):

```bash
curl "http://localhost:3000/api/students?limit=3"
curl "http://localhost:3000/api/students/stats"
curl "http://localhost:3000/api/students/search?q=%D0%98%D0%B2%D0%B0%D0%BD"
curl -X POST http://localhost:3000/api/students/batch \
  -H "Content-Type: application/json" \
  --data-binary @examples/batch.json
curl http://localhost:3000/api/metrics
```

WebSocket для Change Streams: `ws://localhost:3001`. Подключившийся клиент получает
события `insert`, `update`, `delete` по коллекции `students`.

## 4. Что снимать в комментарии к проекту

Скриншоты прикладываются к комментарию проекта, отдельная папка для них не нужна.

- Задание 1: успешное подключение, версия MongoDB и список БД, события heartbeat, ошибка при неверном URI.
- Задание 2: `insertedId`/`insertedIds`, `find` с фильтром, сортировка и пагинация, `updateOne`/`updateMany`, `deleteOne`/`deleteMany`, проекция.
- Задание 3: итерация через `for await`, ошибка `toArray()` из-за heap, агрегации, `$lookup`, создание индексов, `explain()` до/после, текстовый поиск.
- Задание 4: `rs.status()`, успешная транзакция, откат и проверка данных, Change Stream с событиями, Read Preference.
- Задание 5: структура проекта, запуск сервера, `GET /api/students`, `POST /api/students/batch`, `/api/students/stats`, поиск, WebSocket-уведомления, `/api/metrics`, логи с префиксом `[ББМО-01-23]`.

## 5. Структура проекта

```
lr23/
├── config/        # env.js, mongo.js — подключение, валидатор, индексы
├── models/        # валидация, ObjectId, фильтры, groupModel
├── dao/           # StudentDAO
├── services/      # бизнес-логика, кэш TTL 60 с, метрики
├── controllers/   # обработчики HTTP
├── middleware/    # БД, логирование, ошибки
├── routes/        # маршруты /api/...
├── streams/       # Change Stream → WebSocket
├── examples/      # UTF-8 JSON для curl
├── mongodb-connect.js      # задание 1
├── mongodb-crud.js         # задание 2
├── mongodb-advanced.js     # задание 3
├── mongodb-transactions.js # задание 4
├── server.js               # задание 5
└── package.json
```
