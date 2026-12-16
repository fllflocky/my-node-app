#!/usr/bin/env node

const inquirer = require('inquirer');
const { Command } = require('commander');

const TYPE_LABELS = {
  web: 'Web-приложение',
  cli: 'CLI-утилита',
  library: 'Библиотека',
  microservice: 'Микросервис'
};

const program = new Command();

// Позволяем вызывать и как `node task3.js init ...`, и как `node task3.js --name ...`
if (process.argv[2] === 'init') {
  process.argv.splice(2, 1);
}

program
  .name('my-cli')
  .description('Интерактивная инициализация проекта')
  .version('1.0.0')
  .option('-n, --name <name>', 'название проекта')
  .option('-t, --type <type>', 'тип проекта: web, cli, library, microservice')
  .option('--typescript', 'добавить TypeScript')
  .option('--eslint', 'добавить ESLint')
  .option('--prettier', 'добавить Prettier')
  .option('--jest', 'добавить Jest')
  .option('--git', 'инициализировать Git')
  .option('--token <token>', 'токен доступа')
  .option('--no-interactive', 'отключить интерактивный режим')
  .parse(process.argv);

function fail(message) {
  console.error(`Ошибка: ${message}`);
  process.exitCode = 1;
}

async function readStdinName() {
  if (process.stdin.isTTY) return '';
  let data = '';
  for await (const chunk of process.stdin) {
    data += chunk;
  }
  return data.trim().split(/\r?\n/)[0] || '';
}

async function main() {
  const options = program.opts();
  const stdinName = await readStdinName();

  let answers = {
    name: options.name || stdinName,
    type: options.type,
    features: [],
    git: Boolean(options.git),
    token: options.token || ''
  };

  const hasAllFlags = Boolean(options.name && options.type);
  const interactive = options.interactive !== false && process.stdin.isTTY && !hasAllFlags;

  if (interactive) {
    const prompted = await inquirer.prompt([
      { type: 'input', name: 'name', message: 'Введите название проекта:', default: 'my-project' },
      {
        type: 'list',
        name: 'type',
        message: 'Выберите тип проекта:',
        choices: Object.values(TYPE_LABELS),
        default: 'Web-приложение'
      },
      {
        type: 'checkbox',
        name: 'features',
        message: 'Выберите дополнительные опции:',
        choices: ['TypeScript', 'ESLint', 'Prettier', 'Jest'],
        default: ['TypeScript', 'Prettier']
      },
      { type: 'confirm', name: 'git', message: 'Использовать Git?', default: true },
      { type: 'password', name: 'token', message: 'Введите токен доступа:', mask: '*' }
    ]);

    answers = {
      name: prompted.name,
      type: Object.keys(TYPE_LABELS).find((key) => TYPE_LABELS[key] === prompted.type) || prompted.type,
      features: prompted.features,
      git: prompted.git,
      token: prompted.token
    };
  } else if (!options.name && stdinName) {
    answers.name = stdinName;
  }

  if (!answers.name) {
    fail('в неинтерактивном режиме необходимо указать --name');
    return;
  }
  if (!answers.type) {
    fail(hasAllFlags ? 'не указан тип проекта' : 'недостаточно данных. Укажите --type');
    return;
  }
  if (!TYPE_LABELS[answers.type]) {
    fail(`недопустимый тип "${answers.type}". Допустимые значения: ${Object.keys(TYPE_LABELS).join(', ')}`);
    return;
  }

  if (!interactive) {
    const flags = [];
    if (options.typescript) flags.push('TypeScript');
    if (options.eslint) flags.push('ESLint');
    if (options.prettier) flags.push('Prettier');
    if (options.jest) flags.push('Jest');
    answers.features = flags;
    answers.git = Boolean(options.git);
  }

  console.log(`✓ Проект "${answers.name}" успешно инициализирован!`);
  console.log(`  Тип: ${TYPE_LABELS[answers.type]}`);
  console.log(`  Опции: ${answers.features.length ? answers.features.join(', ') : 'нет'}`);
  console.log(`  Git: ${answers.git ? 'да' : 'нет'}`);
  if (answers.token) {
    console.log('  Токен доступа: сохранён');
  }
}

main().catch((err) => {
  console.error(`Ошибка: ${err.message}`);
  process.exitCode = 1;
});
