'use strict';

// Простая защита от NoSQL-инъекций: запрещаем операторы $ и точки в ключах.
function sanitize(value) {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        throw new Error(`Недопустимый ключ: ${key}`);
      }
      out[key] = sanitize(val);
    }
    return out;
  }
  return value;
}

module.exports = sanitize;
