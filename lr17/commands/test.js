const ora = require('ora');
const { Command } = require('commander');
const { runTests } = require('../services/project');
const { success } = require('../utils/output');
const { fail } = require('../utils/errors');

const command = new Command('test')
  .description('запуск тестов')
  .option('-c, --coverage', 'показать покрытие')
  .action((options) => {
    const spinner = ora({
      text: 'Запуск тестов...',
      stream: process.stderr,
      isEnabled: process.stderr.isTTY
    }).start();

    try {
      const result = runTests();
      spinner.succeed(`Пройдено: ${result.passed}/${result.total} тестов`);
      if (options.coverage) {
        success(`Покрытие: ${result.coverage}%`);
      }
    } catch (err) {
      spinner.fail('Тесты не запущены');
      fail(err);
    }
  });

module.exports = command;
