const { error } = require('./output');

function formatError(err) {
  if (process.env.NODE_ENV === 'development') {
    return err && err.stack ? err.stack : String(err);
  }
  return err && err.message ? err.message : String(err);
}

function fail(err) {
  error(`Ошибка: ${formatError(err)}`);
  process.exitCode = 1;
}

function installGlobalHandlers() {
  process.on('uncaughtException', (err) => {
    fail(err);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    fail(reason instanceof Error ? reason : new Error(String(reason)));
    process.exit(1);
  });
}

module.exports = { formatError, fail, installGlobalHandlers };
