const EventEmitter = require('events');

const GROUP = 'ББМО-01-23';

class PluginManager extends EventEmitter {
  constructor() {
    super();
    this.plugins = new Map();
  }

  register(name, handler) {
    this.plugins.set(name, handler);
    this.on(name, handler);
    this.emit('plugin:registered', name);
  }

  remove(name) {
    const handler = this.plugins.get(name);
    if (!handler) return false;
    this.removeListener(name, handler);
    this.plugins.delete(name);
    this.emit('plugin:removed', name);
    return true;
  }
}

function demoPlugins() {
  console.log('=== Система плагинов ===');

  const manager = new PluginManager();

  manager.on('newListener', (eventName) => {
    console.log(`[newListener] Добавлен слушатель "${eventName}"`);
  });

  manager.on('removeListener', (eventName) => {
    console.log(`[removeListener] Удалён слушатель "${eventName}"`);
  });

  // Слушатели для самих событий плагинов (создадут newListener-логи)
  manager.on('plugin:registered', (name) => {
    console.log(`[PLUGIN] Зарегистрирован: ${name}`);
  });
  manager.on('plugin:removed', (name) => {
    console.log(`[PLUGIN] Удалён: ${name}`);
  });

  const loggerHandler = (msg) => console.log(`[log] ${msg}`);
  const alertHandler = (msg) => console.log(`[alert] ${msg}`);

  manager.register('log', loggerHandler);
  console.log();
  manager.register('alert', alertHandler);
  console.log();

  manager.emit('log', 'Тестовое сообщение лога');
  manager.emit('alert', 'Тестовое предупреждение');
  console.log();

  manager.remove('log');
}

function demoLeak() {
  console.log('\n=== Демонстрация утечки ===');
  const emitter = new EventEmitter();
  emitter.setMaxListeners(0); // отключаем warning ради демонстрации

  for (let i = 0; i < 10; i++) emitter.on('data', () => {});
  console.log(`Слушателей до: ${emitter.listenerCount('data')}`);

  for (let i = 0; i < 1000; i++) emitter.on('data', () => {});
  console.log(`Слушателей после добавления 1000: ${emitter.listenerCount('data')}`);

  emitter.removeAllListeners('data');
  console.log(`Слушателей после removeAllListeners: ${emitter.listenerCount('data')}`);
}

async function demoAsync() {
  console.log('\n=== Асинхронные слушатели ===');
  const emitter = new EventEmitter();

  emitter.on('async-event', async () => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    console.log(`[${GROUP}] async-слушатель завершён через 100ms`);
  });

  emitter.emit('async-event');
  console.log(`[${GROUP}] emit вызван (не ждёт async-слушатель)`);

  await new Promise((resolve) => setTimeout(resolve, 150));
}

async function main() {
  demoPlugins();
  demoLeak();
  await demoAsync();
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
