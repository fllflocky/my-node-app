# Лабораторная работа №19

Исследование методов работы модуля Events.

- Группа: ББМО-01-23
- Вариант: 22
- Студент: Шингель Милана

## Запуск

```bash
cd /d/гит/my-node-app/lr19
node events-basic.js
node events-once.js
node events-class.js
node events-advanced.js
node event-bus.js
```

Для задания 5 (в другом окне терминала):

```bash
curl http://localhost:3000/metrics
```

## Файлы

- `events-basic.js` — базовый EventEmitter, `emit()` возвращает true/false.
- `events-once.js` — `on` vs `once`, `listenerCount`, `removeListener`, `removeAllListeners`, порядок вызова.
- `events-class.js` — класс `DatabaseConnection extends EventEmitter`, события connect/query/close/error.
- `events-advanced.js` — `newListener`/`removeListener`, PluginManager, утечка слушателей, async-слушатель.
- `event-bus.js` — EventBus с приоритетами, wildcard (`onAny`), once-кэш, метрики, обработка ошибок, интеграция с `os` и `http` (`GET /metrics`).
