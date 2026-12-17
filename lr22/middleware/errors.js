'use strict';

const { ValidationError } = require('../utils/validation');

const STATUS_MAP = {
  ER_DUP_ENTRY: 409,
  ER_NO_REFERENCED_ROW: 400,
  ER_NO_REFERENCED_ROW_2: 400,
  ECONNREFUSED: 503,
  ER_ACCESS_DENIED_ERROR: 503,
};

function statusFor(err) {
  if (err instanceof ValidationError) return 400;
  if (err.status && err.status >= 400 && err.status < 600) return err.status;
  if (err.type === 'entity.too.large') return 413;
  return STATUS_MAP[err.code] || 500;
}

function errorMiddleware() {
  return async (ctx, next) => {
    try {
      await next();
    } catch (err) {
      const status = statusFor(err);
      ctx.status = status;
      ctx.body = {
        error: {
          code: err.code || err.name || 'INTERNAL_ERROR',
          message: err.message || 'Внутренняя ошибка сервера',
        },
      };
      if (status >= 500) console.error('[ERROR]', err);
    }
  };
}

module.exports = errorMiddleware;
