# Что cần запечатлеть на скринах (ЛР17)

Все команды выполняются из папки:

```bash
cd /d/гит/my-node-app/lr17
```

## Задание 1 — `task1.js`

```bash
node task1.js
node task1.js greet "Иван"
node task1.js info
node task1.js unknown
echo $?
```

Скрины:
1. Запуск без аргументов (справка).
2. Успешный `greet`.
3. Команда `info` (ФИО, группа ББМО-01-23, дата).
4. Ошибка неизвестной команды + `echo $?` (=1).

## Задание 2 — `task2.js`

```bash
node task2.js --help
node task2.js generate --help
node task2.js generate --type pdf --output report.pdf --verbose
node task2.js generate --type html --dry-run
node task2.js generate --type unknown
node task2.js --version
```

Скрины:
1. Главная справка `--help`.
2. Справка `generate --help`.
3. Выполнение с опциями.
4. Режим `--dry-run`.
5. Ошибка валидации типа.
6. Версия `--version`.

## Задание 3 — `task3.js`

```bash
node task3.js init
node task3.js init --name my-project --type cli --typescript --prettier --git
node task3.js init --no-interactive
echo "my-project" | node task3.js init --no-interactive
```

Скрины:
1. Полный интерактивный диалог (input, list, checkbox, confirm, password).
2. Неинтерактивный режим с флагами.
3. Ошибка при `--no-interactive` без данных.
4. Передача данных через `stdin` (ошибка: не хватает `--type`).

## Задание 4 — `task4.js`

```bash
node task4.js process --files demo/a.txt demo/b.txt demo/c.txt
node task4.js process --files demo/a.txt demo/missing.txt
node task4.js process --files demo/a.txt > result.json
type result.json
```

Скрины:
1. Цветной вывод (успех/ошибка/предупреждение).
2. Спиннер и прогресс-бар во время обработки.
3. Разделение потоков: stdout в `result.json`, stderr в терминале.
4. Принцип `Silence is Golden` (в терминале ничего нет, данные в файле).
5. Содержимое `result.json` (`type result.json`).

## Задание 5 — полноценное CLI

```bash
npm link
my-cli --help
my-cli init --name my-app --type cli
my-cli build --dry-run
copy config.example.json config.json
my-cli build
my-cli test --coverage
del config.json
my-cli build
set NODE_ENV=development && my-cli build
set NODE_ENV=production && my-cli build
npm test
npm run build:bin
dist-bin\my-cli.exe --version
dist-bin\my-cli.exe init --name test --type cli
```

Скрины:
1. Структура проекта: `tree /F` (или `find . -maxdepth 2 -type f` в Git Bash).
2. `init`.
3. `build` (успешный и/или dry-run).
4. `test --coverage`.
5. `deploy --env production` с подтверждением (`my-cli deploy --env production`, ввести `y`).
6. Работа автономного бинарника `.exe`.
7. Обработка not found конфига (без стектрейса).
8. Разница `NODE_ENV=development` и `NODE_ENV=production`.
9. Результаты `npm test`.

> Для скрина `deploy` в неинтерактивном режиме используйте `my-cli deploy --env production --force`.
