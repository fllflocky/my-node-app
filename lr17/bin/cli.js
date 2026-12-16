#!/usr/bin/env node

const { Command } = require('commander');
const { installGlobalHandlers } = require('../utils/errors');

const program = new Command();

installGlobalHandlers();

program
  .name('my-cli')
  .description('CLI-приложение для лабораторной работы №17')
  .version('1.0.0')
  .option('-v, --verbose', 'подробный вывод');

program.addCommand(require('../commands/init'));
program.addCommand(require('../commands/build'));
program.addCommand(require('../commands/test'));
program.addCommand(require('../commands/deploy'));

if (process.argv.length <= 2) {
  program.outputHelp();
} else {
  program.parseAsync(process.argv).catch((err) => {
    console.error(`Ошибка: ${err.message}`);
    process.exitCode = 1;
  });
}
