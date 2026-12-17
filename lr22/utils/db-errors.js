'use strict';

const KNOWN = {
  ECONNREFUSED: 'Сервер недоступен',
  ETIMEDOUT: 'Таймаут подключения',
  PROTOCOL_CONNECTION_LOST: 'Соединение потеряно',
  ER_ACCESS_DENIED_ERROR: 'Неверный пароль',
  ER_PARSE_ERROR: 'Синтаксическая ошибка SQL',
  ER_DUP_ENTRY: 'Дублирование уникального ключа',
  ER_NO_REFERENCED_ROW: 'Нарушение внешнего ключа',
  ER_NO_REFERENCED_ROW_2: 'Нарушение внешнего ключа',
  ER_BAD_NULL_ERROR: 'NULL в NOT NULL столбце',
  ER_DATA_TOO_LONG: 'Слишком длинное значение',
};

function describe(error) {
  const code = error && error.code ? error.code : 'UNKNOWN';
  const title = KNOWN[code] || 'Неизвестная ошибка';
  let message = error && error.message ? error.message.split('\n')[0] : String(error);
  // Node.jsAggregateError для ECONNREFUSED содержит пустое message — берём детали вложенных ошибок.
  if (code === 'ECONNREFUSED' && error.errors && error.errors.length) {
    message = error.errors.map((item) => item.message).join('; ');
  }
  return `[${code}] ${title}: ${message}`;
}

module.exports = { describe, KNOWN };
