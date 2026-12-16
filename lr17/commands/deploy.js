const inquirer = require('inquirer');
const ora = require('ora');
const { Command } = require('commander');
const { deployProject } = require('../services/project');
const { success, warn, info } = require('../utils/output');
const { fail } = require('../utils/errors');

const command = new Command('deploy')
  .description('развёртывание проекта')
  .option('-e, --env <env>', 'окружение: development или production', 'development')
  .option('-f, --force', 'пропустить подтверждение')
  .option('--no-interactive', 'отключить интерактивный режим')
  .action(async (options) => {
    try {
      let confirmed = options.force;

      if (options.env === 'production' && !confirmed) {
        if (!process.stdin.isTTY || options.interactive === false) {
          fail(new Error('в неинтерактивном режиме для production укажите --force'));
          return;
        }

        warn('Вы собираетесь развернуть проект в production!');
        const answer = await inquirer.prompt([
          { type: 'confirm', name: 'confirm', message: 'Продолжить?', default: false }
        ]);
        confirmed = answer.confirm;
      }

      if (!confirmed) {
        info('Развёртывание отменено');
        return;
      }

      const spinner = ora({
        text: 'Развёртывание...',
        stream: process.stderr,
        isEnabled: process.stderr.isTTY
      }).start();

      const result = deployProject({ env: options.env, force: Boolean(options.force) });
      spinner.succeed('Развёрнуто успешно');
      info(`URL: ${result.url}`);
      success(`Окружение: ${result.env}`);
    } catch (err) {
      fail(err);
    }
  });

module.exports = command;
