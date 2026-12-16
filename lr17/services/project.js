function initProject({ name, type }) {
  if (!name) {
    const err = new Error('не указано название проекта');
    err.code = 'NAME_REQUIRED';
    throw err;
  }
  if (!type) {
    const err = new Error('не указан тип проекта');
    err.code = 'TYPE_REQUIRED';
    throw err;
  }

  return {
    name,
    type,
    steps: [`Проект "${name}" создан`, 'Установлены зависимости', 'Инициализирован Git-репозиторий'],
    ready: true
  };
}

function buildProject({ config, dryRun = false } = {}) {
  const projectName = (config && config.name) || 'my-app';

  if (dryRun) {
    return { dryRun: true, artifact: `dist/${projectName}.js`, steps: ['Сборка не выполнена (dry-run)'] };
  }

  return {
    dryRun: false,
    artifact: `dist/${projectName}.js`,
    duration: '2.3s',
    steps: ['Конфигурация прочитана', 'Сборка завершена']
  };
}

function runTests() {
  return { passed: 15, total: 15, coverage: 87 };
}

function deployProject({ env = 'development', force = false } = {}) {
  return {
    env,
    force,
    url: env === 'production' ? 'https://my-app.example.com' : 'https://dev.my-app.example.com'
  };
}

module.exports = { initProject, buildProject, runTests, deployProject };
