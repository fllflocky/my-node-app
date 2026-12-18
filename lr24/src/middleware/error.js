'use strict';

const { AppError } = require('../utils/errors');

function errorMiddleware() {
  return async (ctx, next) => {
    try {
      await next();
    } catch (err) {
      // Joi validation errors
      if (err.isJoi) {
        ctx.status = 400;
        ctx.body = {
          error: 'Validation failed',
          details: err.details.map((d) => ({ field: d.path.join('.'), message: d.message })),
        };
        return;
      }

      // Mongo duplicate key
      if (err.code === 11000) {
        ctx.status = 409;
        ctx.body = { error: 'Email already exists', status: 409 };
        return;
      }

      // Invalid ObjectId from driver
      if (err.name === 'BSONError' || err.message === 'input must be a 24 character hex string, 12 byte Uint8Array, or an integer') {
        ctx.status = 404;
        ctx.body = { error: 'User not found', status: 404 };
        return;
      }

      // NoSQL injection guard
      if (err.message && err.message.startsWith('Недопустимый ключ')) {
        ctx.status = 400;
        ctx.body = { error: 'Validation failed', details: [{ field: 'body', message: err.message }] };
        return;
      }

      // JWT errors
      if (err.name === 'TokenExpiredError') {
        ctx.status = 401;
        ctx.body = { error: 'Token expired, please refresh', status: 401 };
        return;
      }
      if (err.name === 'JsonWebTokenError') {
        ctx.status = 401;
        ctx.body = { error: 'Invalid token', status: 401 };
        return;
      }

      const status = err.status || err.statusCode || 500;
      ctx.status = status;
      const body = { error: err.message || 'Internal Server Error', status };
      if (err.details) body.details = err.details;
      ctx.body = body;

      if (status >= 500) {
        console.error('[ERROR]', err.stack || err);
      }
    }
  };
}

module.exports = errorMiddleware;
