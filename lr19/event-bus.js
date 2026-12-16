const EventEmitter = require('events');
const http = require('http');
const os = require('os');

const GROUP = 'ББМО-01-23';
const PORT = process.env.PORT || 3000;

class EventBus extends EventEmitter {
  constructor() {
    super();
    this.metrics = {
      group: GROUP,
      events: {},
      errors: {},
      total: 0,
      lastEventAt: null
    };
  }

  on(event, listener, priority = 0) {
    const wrapped = { listener, priority, once: false };
    if (!this._priorityListeners) this._priorityListeners = new Map();
    const list = this._priorityListeners.get(event) || [];
    list.push(wrapped);
    // сортировка: высокий приоритет раньше, при равенстве - порядок добавления
    list.sort((a, b) => b.priority - a.priority || 0);
    this._priorityListeners.set(event, list);
    return super.on(event, listener);
  }

  once(event, listener, priority = 0) {
    const wrapper = (...args) => {
      this.off(event, wrapper);
      return listener(...args);
    };
    wrapper._original = listener;
    return this.on(event, wrapper, priority);
  }

  off(event, listener) {
    if (this._priorityListeners && this._priorityListeners.has(event)) {
      const list = this._priorityListeners.get(event).filter(
        (item) => item.listener !== listener && item.listener._original !== listener
      );
      this._priorityListeners.set(event, list);
    }
    return super.removeListener(event, listener);
  }

  onAny(listener) {
    this._anyListeners = this._anyListeners || [];
    this._anyListeners.push(listener);
    return this;
  }

  emit(event, ...args) {
    // метрики
    this.metrics.events[event] = (this.metrics.events[event] || 0) + 1;
    this.metrics.total += 1;
    this.metrics.lastEventAt = new Date().toISOString();

    // wildcard
    if (this._anyListeners) {
      for (const listener of this._anyListeners) {
        try {
          listener(event, ...args);
        } catch (err) {
          this._recordError(event, err);
        }
      }
    }

    const list = (this._priorityListeners && this._priorityListeners.get(event)) || [];
    let hadListener = list.length > 0;

    for (const item of [...list]) {
      try {
        item.listener(...args);
      } catch (err) {
        this._recordError(event, err);
        console.error(`[ERROR] [${GROUP}] Ошибка в слушателе "${event}": ${err.message}`);
      }
    }

    // если нет priority-слушателей, fallback на стандартное поведение
    if (!hadListener) {
      hadListener = super.emit(event, ...args);
    }

    return hadListener;
  }

  _recordError(event, err) {
    this.metrics.errors[event] = (this.metrics.errors[event] || 0) + 1;
  }

  getMetrics() {
    const listeners = {};
    if (this._priorityListeners) {
      for (const [event, list] of this._priorityListeners.entries()) {
        listeners[event] = list.length;
      }
    }
    return {
      group: this.metrics.group,
      events: this.metrics.events,
      errors: this.metrics.errors,
      total: this.metrics.total,
      lastEventAt: this.metrics.lastEventAt,
      listeners
    };
  }
}

function demo(bus) {
  console.log(`=== EventBus (группа ${GROUP}) ===\n`);

  console.log('--- Приоритеты ---');
  bus.on('priority-demo', () => console.log('[priority 0]  Низкий приоритет'), 0);
  bus.on('priority-demo', () => console.log('[priority 10] Высокий приоритет'), 10);
  bus.on('priority-demo', () => console.log('[priority 5]  Средний приоритет'), 5);
  bus.emit('priority-demo');

  console.log('\n--- Wildcard ---');
  bus.onAny((event, ...args) => {
    console.log(`[onAny] Событие "${event}" с аргументами: ${JSON.stringify(args)}`);
  });
  bus.on('greet', (name) => console.log(`[greet] Привет, ${name}!`));
  bus.on('info', (group) => console.log(`[info] Группа: ${group}`));
  bus.emit('greet', 'Иван');
  bus.emit('info', GROUP);

  console.log('\n--- Once-кэш ---');
  let onceCalls = 0;
  bus.once('tick', () => {
    onceCalls += 1;
    console.log(`[tick] once-слушатель сработал (вызов ${onceCalls})`);
  });
  bus.on('tick', (n) => console.log(`[tick] Вызов ${n}`));
  bus.emit('tick', 1);
  bus.emit('tick', 2);
  bus.emit('tick', 3);
  console.log(`once-слушатель вызван: ${onceCalls} раз`);

  console.log('\n--- Обработка ошибок ---');
  bus.on('test', () => {
    throw new Error('ошибка в обработчике test');
  });
  bus.on('test2', () => {
    throw new Error('ошибка в обработчике test2');
  });
  bus.emit('test');
  bus.emit('test2');

  console.log('\n--- Интеграция с os ---');
  bus.on('system:stats', (stats) => {
    console.log(`[system] host=${stats.hostname} platform=${stats.platform} freeMem=${stats.freeMemGb}GB`);
  });
  bus.emit('system:stats', {
    hostname: os.hostname(),
    platform: os.platform(),
    freeMemGb: (os.freemem() / 1024 / 1024 / 1024).toFixed(2)
  });

  console.log('\n--- Метрики ---');
  console.log(JSON.stringify(bus.getMetrics(), null, 2));
}

function startServer(bus) {
  const server = http.createServer((req, res) => {
    bus.emit('request', { method: req.method, url: req.url });

    if (req.method === 'GET' && req.url === '/metrics') {
      const body = JSON.stringify(bus.getMetrics(), null, 2);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(body);
      return;
    }

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ message: 'EventBus server', group: GROUP, endpoints: ['/metrics'] }));
  });

  server.listen(PORT, () => {
    console.log(`\nHTTP сервер запущен: http://localhost:${PORT}`);
    console.log(`Метрики: http://localhost:${PORT}/metrics`);
  });

  return server;
}

const bus = new EventBus();
demo(bus);
startServer(bus);
