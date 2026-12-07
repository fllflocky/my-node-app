const http = require('http');
const EventEmitter = require('events');
const logger = require('./logger');

class AppServer extends EventEmitter {
  constructor() {
    super();
    this.server = http.createServer((req, res) => {
      this.emit('request:received', { url: req.url, method: req.method });
      const match = req.url.match(/^\/order\/(\d+)$/);
      if (req.method === 'GET' && match) {
        const orderId = match[1];
        orderHandler.processOrder(orderId);
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Заказ #${orderId} принят в обработку\n`);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Hello from Event-Driven Server!\n');
    });
  }
  start(port) {
    this.server.listen(port, () => {
      this.emit('server:started', port);
    });
  }
  stop() {
    this.server.close(() => {
      this.emit('server:stopped');
    });
  }
}

class OrderHandler extends EventEmitter {
  processOrder(orderId) {
    this.emit('order:start', orderId);
    setTimeout(() => {
      this.emit('order:processing', { orderId, message: 'Идёт обработка...' });
      setTimeout(() => {
        const sum = Math.floor(Math.random() * 901) + 100;
        this.emit('order:complete', { orderId, sum });
      }, 2000);
    }, 2000);
  }
}

class UserTracker extends EventEmitter {
  trackAction(userId, action, metadata) {
    this.emit('user:action', {
      userId, action, timestamp: new Date().toISOString(), metadata,
      id: Math.random().toString(36).substr(2, 9),
    });
  }
}

function computePi() {
  function arctan(x) {
    let sum = 0, term = x, n = 1, sign = 1;
    for (let i = 0; i < 30; i++) {
      sum += sign * (term / n);
      term *= x * x; n += 2; sign *= -1;
    }
    return sum;
  }
  return (4 * (4 * arctan(1 / 5) - arctan(1 / 239))).toFixed(7);
}

const app = new AppServer();
const orderHandler = new OrderHandler();
const tracker = new UserTracker();

logger.setupLogger(app);

app.on('server:started', (port) => console.log(`Сервер запущен на порту ${port}`));
app.on('request:received', ({ method, url }) => console.log(`Получен запрос: ${method} ${url}`));
app.on('server:stopped', () => console.log('Сервер остановлен'));

orderHandler.on('order:start', (orderId) => console.log(`[order:start] Заказ #${orderId} начат`));
orderHandler.on('order:processing', ({ orderId, message }) => console.log(`[order:processing] Заказ #${orderId}: ${message}`));
orderHandler.on('order:complete', ({ orderId, sum }) => {
  console.log(`[order:complete] Заказ #${orderId} завершён на сумму ${sum} руб. PI = ${computePi()}`);
});

tracker.on('user:action', ({ userId, action, timestamp, id, metadata }) => {
  console.log(`Пользователь ${userId} совершил действие "${action}"`);
  console.log(`Время: ${timestamp}`);
  console.log(`ID события: ${id}`);
  console.log(`Доп. данные: ${JSON.stringify(metadata)}\n---`);
});

app.start(3000);
tracker.trackAction(1, 'login', { ip: '192.168.1.10', browser: 'Chrome' });
tracker.trackAction(2, 'purchase', { item: 'book', price: 500 });

setTimeout(() => { app.stop(); }, 10000);
