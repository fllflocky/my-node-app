const inquirer = require('inquirer');
const { Command } = require('commander');
const { initProject } = require('../services/project');
const { success, info } = require('../utils/output');
const { fail } = require('../utils/errors');

const TYPE_LABELS = {
  web: 'Web-приложение',
  cli: 'CLI-утилита',
  library: 'Библиотека',
  microservice: 'Микросервис'
};

const command = new Command('init')
  .description('инициализация проекта')
  .option('-n, --name <name>', 'название проекта')
  .option('-t, --type <type>', 'тип проекта: web, cli, library, microservice')
  .option('--no-interactive', 'отключить интерактивный режим');

command.action(async (options) => {
  try {
    let name = options.name;
    let type = options.type;

    const canAsk = options.interactive !== false && process.stdin.isTTY && (!name || !type);

    if (canAsk) {
      const answers = await inquirer.prompt([
        { type: 'input', name: 'name', message: 'Введите название проекта:', default: 'my-app' },
        {
          type: 'list',
          name: 'type',
          message: 'Выберите тип проекта:',
          choices: Object.values(TYPE_LABELS),
          default: 'CLI-утилита'
        }
      ]);
      name = answers.name;
      type = Object.keys(TYPE_LABELS).find((key) => TYPE_LABELS[key] === answers.type) || answers.type;
    }

    if (!name || !type) {
      fail(new Error('в неинтерактивном режиме необходимо указать --name и --type'));
      return;
    }

    const result = initProject({ name, type });

    result.steps.forEach((step) => success(step));
    info('Проект готов к работе!');
  } catch (err) {
    fail(err);
  }
});

module.exports = command;
