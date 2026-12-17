# ЛР21 — Потоки в Node.js (streams)

Группа: **ББМО-01-23**, студент: **Шингель Милана** (вариант 22).

## Запуск (Git Bash / PowerShell)

```bash
cd lr21

# Задание 1 — Readable-поток
node stream-readable.js

# Задание 2 — Writable-поток + backpressure
node stream-writable.js

# Задание 3 — pipe() и pipeline()
node stream-pipe.js

# Задание 4 — Transform + Object Mode + async iterator
node stream-transform.js

# Задание 5 — полноценный конвейер (генерация -> transform -> CSV)
node stream-pipeline.js
```

## Что снимать на скрины (по методичке)

### Задание 1
- запуск `node stream-readable.js`;
- вывод чанков `[CHUNK N] ...`;
- сообщение `[END]`, количество чанков и общий размер.

### Задание 2
- запуск `node stream-writable.js`;
- запись данных и возврат `write()`;
- момент, когда `write()` вернул `false` (буфер переполнен);
- событие `[DRAIN]` и `[FINISH]`.

### Задание 3
- успешный `pipe()`;
- `pipe()` с ошибкой (показано, что целевой поток не закрыт автоматически);
- успешный `pipeline()`;
- `pipeline()` с ошибкой (автозакрытие потоков);
- цепочка потоков `input.txt -> uppercase -> reverse -> output-chain.txt`;
- содержимое выходных файлов (`output-pipe.txt`, `output-pipeline.txt`, `output-chain.txt`).

### Задание 4
- работа `UpperCaseTransform`;
- работа `JsonParserTransform`;
- работа `FilterTransform` / Object Mode;
- демо async iterator (`for await`);
- цепочка Transform-потоков.

### Задание 5
- структура проекта (`ls`/дерево папки `lr21`);
- запуск конвейера и прогресс-бар;
- итоговые результаты (счётчики, время, скорость);
- содержимое `students.csv` (первые строки);
- демонстрация backpressure;
- отмена по таймауту (корректное закрытие/освобождение);
- содержимое `errors.log`;
- сравнение с async iterator.

## Примечания
- В задании 5 используется `AbortController` + `pipeline(..., { signal })` для отмены по таймауту.
- Файлы `students.csv`, `errors.log` и выходные файлы задания 3 создаются при запуске (в `.gitignore` не обязательно, но можно не коммитить генерируемые результаты).
