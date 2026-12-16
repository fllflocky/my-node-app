# Лабораторная работа №17

Исследование методов создания CLI-приложений.

- Вариант: 22
- Группа: ББМО-01-23
- Студент: Шингель Милана

## Установка

```bash
cd /d/гит/my-node-app/lr17
npm install
```

## Задания 1–4

```bash
node task1.js
node task2.js --help
node task3.js init
node task4.js process --files demo/a.txt demo/b.txt demo/c.txt
```

Подробные команды для скринов — в [SCREENSHOTS.md](SCREENSHOTS.md).

## Задание 5 — архитектура

```text
bin/         точка входа (#!/usr/bin/env node)
commands/    init.js, build.js, test.js, deploy.js
services/    project.js, config.js — бизнес-логика
utils/       output.js, errors.js — форматирование и ошибки
tests/       юнит- и интеграционные тесты (Jest)
screenshots/ папка для скринов отчёта
```

### Локальная установка

```bash
npm link
my-cli --help
my-cli init --name my-app --type cli
my-cli build --dry-run
copy config.example.json config.json
my-cli build
my-cli test --coverage
my-cli deploy --env production
```

### Тесты

```bash
npm test
```

### Автономный бинарник

```bash
npm run build:bin
dist-bin\my-cli.exe --version
dist-bin\my-cli.exe init --name test --type cli
```

### Обработка ошибок

- `uncaughtException` и `unhandledRejection` перехватываются в `bin/cli.js`.
- В `production` — краткое сообщение, в `development` — стектрейс.

```bash
del config.json
my-cli build
set NODE_ENV=development && my-cli build
set NODE_ENV=production && my-cli build
```

## Git

```bash
cd /d/гит/my-node-app
git add lr17
git commit -m "Add lab 17 CLI tasks"
git push
```
