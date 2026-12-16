#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { Command } = require('commander');

const program = new Command();
const REPORT_TYPES = ['html', 'pdf', 'json', 'csv'];
const CONVERT_FORMATS = ['json', 'csv', 'txt'];

program
  .name('my-cli')
  .description('CLI-приложение для лабораторной работы №17')
  .version('1.0.0')
  .option('-v, --verbose', 'подробный вывод');

function verbose(message) {
  if (program.opts().verbose) {
    console.log(`[VERBOSE] ${message}`);
  }
}

function fail(message) {
  console.error(`Ошибка: ${message}`);
  process.exitCode = 1;
}

program
  .command('generate')
  .description('сгенерировать отчёт')
  .option('-t, --type <type>', 'тип отчёта (по умолчанию: "html")', 'html')
  .option('-o, --output <path>', 'путь для сохранения')
  .option('-f, --force', 'перезаписать существующий файл')
  .option('--dry-run', 'показать что будет сделано без выполнения')
  .action((options) => {
    const type = String(options.type).toLowerCase();
    if (!REPORT_TYPES.includes(type)) {
      fail(`недопустимый тип отчёта "${options.type}". Допустимые значения: ${REPORT_TYPES.join(', ')}`);
      return;
    }

    const output = options.output || `./output.${type}`;

    verbose('Запуск генерации отчёта...');
    verbose(`Тип отчёта: ${type}`);
    verbose(`Путь сохранения: ${output}`);

    if (options.dryRun) {
      console.log(`[DRY-RUN] Будет сгенерирован отчёт типа: ${type}`);
      console.log(`[DRY-RUN] Файл будет сохранён в: ${output}`);
      console.log('[DRY-RUN] Действия не выполнены (режим проверки)');
      return;
    }

    const target = path.resolve(output);
    if (fs.existsSync(target) && !options.force) {
      fail(`файл "${output}" уже существует. Используйте --force для перезаписи`);
      return;
    }

    fs.writeFileSync(target, `Отчёт типа ${type}, создан ${new Date().toLocaleString('ru-RU')}\n`, 'utf8');
    console.log(`Отчёт успешно сгенерирован: ${output}`);
  });

program
  .command('convert')
  .description('конвертировать файл')
  .requiredOption('-i, --input <path>', 'путь к исходному файлу')
  .option('-f, --format <format>', 'целевой формат (по умолчанию: "json")', 'json')
  .option('-o, --output <path>', 'путь для сохранения')
  .option('--dry-run', 'показать что будет сделано без выполнения')
  .action((options) => {
    const format = String(options.format).toLowerCase();
    if (!CONVERT_FORMATS.includes(format)) {
      fail(`недопустимый формат "${options.format}". Допустимые значения: ${CONVERT_FORMATS.join(', ')}`);
      return;
    }

    const output = options.output || `./converted.${format}`;

    verbose('Запуск конвертации...');
    verbose(`Исходный файл: ${options.input}`);
    verbose(`Целевой формат: ${format}`);
    verbose(`Путь сохранения: ${output}`);

    if (options.dryRun) {
      console.log(`[DRY-RUN] Будет сконвертирован файл: ${options.input}`);
      console.log(`[DRY-RUN] Результат будет сохранён в: ${output}`);
      console.log('[DRY-RUN] Действия не выполнены (режим проверки)');
      return;
    }

    if (!fs.existsSync(options.input)) {
      fail(`файл "${options.input}" не найден`);
      return;
    }

    const content = fs.readFileSync(options.input, 'utf8');
    fs.writeFileSync(path.resolve(output), content, 'utf8');
    console.log(`Файл успешно сконвертирован: ${output}`);
  });

program.parse(process.argv);
