'use strict';

function loggerMiddleware() {
  return async (ctx, next) => {
    const start = Date.now();
    try {
      await next();
    } finally {
      const ms = Date.now() - start;
      const entry = {
        time: new Date().toISOString(),
        method: ctx.method,
        path: ctx.path,
        status: ctx.status,
        ms,
        ip: ctx.ip,
        group: ctx.groupCode || process.env.GROUP_CODE || 'ББМО-01-23',
      };
      console.log(JSON.stringify(entry));
    }
  };
}

module.exports = loggerMiddleware;
