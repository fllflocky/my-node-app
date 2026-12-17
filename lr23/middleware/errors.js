'use strict';

const { ValidationError } = require('../models/validation');

function statusFor(err) {
  if (err instanceof ValidationError) return 400;
  if (err.code === 'BAD_OBJECT_ID') return 400;
  if (err.code === 11000 || err.name === 'DuplicateKeyError') return 409;
  if (err.codeName === 'DocumentValidationFailure') return 400;
  if (err.name === 'MongoServerError' && /not primary|node is recovering/u.test(err.message)) return 503;
  if (err.status && err.status >= 400 && err.status < 600) return err.status;
  return 500;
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
