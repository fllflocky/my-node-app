const ora = require('ora');
const { Command } = require('commander');
const { loadConfig } = require('../services/config');
const { buildProject } = require('../services/project');
const { success, info } = require('../utils/output');
const { fail } = require('../utils/errors');

const command = new Command('build')
  .description('сборка проекта')
  .option('-c, --config <path>', 'путь к файлу конфигурации', 'config.json')
  .option('--dry-run', 'показать действия без выполнения')
  .action((options) => {
    const spinner = ora({
      text: 'Сборка проекта...',
      stream: process.stderr,
      isEnabled: process.stderr.isTTY
    }).start();

    try {
      const config = options.dryRun ? { name: 'my-app' } : loadConfig(options.config);
      const result = buildProject({ config, dryRun: options.dryRun });

      if (result.dryRun) {
        spinner.info('Сборка не выполнена (dry-run)');
      } else {
        spinner.succeed(`Сборка завершена за ${result.duration}`);
      }
      success(`Результат: ${result.artifact}`);
    } catch (err) {
      spinner.fail('Сборка не выполнена');
      fail(err);
      if (err.details && process.env.NODE_ENV !== 'development') {
        info(`Подробности: ${err.details}`);
      }
    }
  });

module.exports = command;
