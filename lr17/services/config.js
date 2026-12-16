const fs = require('fs');
const path = require('path');

function loadConfig(configPath) {
  const target = path.resolve(configPath || 'config.json');
  const fileName = path.basename(target);

  if (!fs.existsSync(target)) {
    const err = new Error(`файл ${fileName} не найден`);
    err.code = 'CONFIG_NOT_FOUND';
    err.details = `${fileName} отсутствует в корне проекта`;
    throw err;
  }

  try {
    return JSON.parse(fs.readFileSync(target, 'utf8'));
  } catch (err) {
    const parseError = new Error('не удалось прочитать файл конфигурации');
    parseError.code = 'CONFIG_INVALID';
    parseError.details = err.message;
    throw parseError;
  }
}

module.exports = { loadConfig };
