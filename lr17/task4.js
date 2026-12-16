#!/usr/bin/env node

const fs = require('fs');
const chalk = require('chalk');
const ora = require('ora');
const cliProgress = require('cli-progress');
const { Command } = require('commander');

if (!process.stdout.isTTY || !process.stderr.isTTY) {
  chalk.level = 0;
}

const program = new Command();

program
  .name('my-cli')
  .description('Демонстрация форматированного вывода')
  .version('1.0.0');

program
  .command('process')
  .description('обработать список файлов')
  .option('-f, --files <files...>', 'список файлов')
  .option('-o, --output <path>', 'сохранить результат в файл')
  .action((options) => {
    const files = options.files || [];

    if (files.length === 0) {
      console.error(chalk.red('✖ Ошибка: не указаны файлы (используйте --files)'));
      process.exitCode = 1;
      return;
    }

    const spinner = ora({
      text: chalk.blue('Обработка файлов...'),
      stream: process.stderr,
      isEnabled: process.stderr.isTTY
    }).start();

    const processed = [];
    const missing = [];

    const bar = new cliProgress.SingleBar({
      format: '[{bar}] {percentage}% | {value}/{total} | ETA: {eta}s',
      stream: process.stderr,
      noTTYOutput: true,
      clearOnComplete: true
    }, cliProgress.Presets.shades_classic);

    bar.start(files.length, 0);

    files.forEach((file, index) => {
      if (fs.existsSync(file)) {
        processed.push(file);
        console.error(chalk.green(`✔ Файл ${file} обработан`));
      } else {
        missing.push(file);
        console.error(chalk.red(`✖ Файл ${file} не найден`));
      }
      bar.update(index + 1);
    });

    bar.stop();
    spinner.stop();

    if (missing.length > 0) {
      console.error(chalk.yellow(`⚠ Пропущено ${missing.length} файл(ов)`));
    }

    const result = {
      processed,
      missing,
      total: files.length,
      success: missing.length === 0
    };

    if (options.output) {
      fs.writeFileSync(options.output, JSON.stringify(result, null, 2), 'utf8');
      console.error(chalk.blue(`Результат сохранён: ${options.output}`));
    } else {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    }

    if (missing.length > 0) {
      process.exitCode = 1;
    }
  });

program.parse(process.argv);
