const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();
const PORT = 3000;

app.use(bodyParser());

// 2. Middleware обработки ошибок
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    console.error('Ошибка:', err.message);
    ctx.status = err.status || 500;
    ctx.body = {
      error: err.message || 'Внутренняя ошибка сервера',
      status: ctx.status
    };
  }
});

// 1. Middleware логирования
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  const time = new Date().toLocaleString('ru-RU');
  console.log(`[${time}] ${ctx.method} ${ctx.url} - ${ms}ms`);
});

// 3. Middleware авторизации для защищенных маршрутов
async function authMiddleware(ctx, next) {
  const authHeader = ctx.headers['authorization'];
  if (!authHeader) {
    ctx.status = 401;
    ctx.body = { error: 'Требуется авторизация' };
    return;
  }
  await next();
}

// Пример обычного маршрута
router.get('/', (ctx) => {
  ctx.body = { message: 'Сервер работает' };
});

// Защищенный маршрут
router.get('/protected', authMiddleware, (ctx) => {
  ctx.body = { message: 'Доступ разрешен. Секретные данные.' };
});

// 4. Маршрут для проверки обработки ошибок
router.get('/error', async () => {
  throw new Error('Тестовая ошибка на сервере');
});

app.use(router.routes());
app.use(router.allowedMethods());

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
