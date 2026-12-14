const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();
const PORT = 3000;

app.use(bodyParser());

let users = [
  { id: 1, name: 'Иванов Иван', group: '478' },
  { id: 2, name: 'Петров Петр', group: '478' }
];
let nextId = 3;

// GET /api/users - список всех пользователей
router.get('/api/users', (ctx) => {
  ctx.body = users;
});

// POST /api/users - добавить пользователя
router.post('/api/users', (ctx) => {
  const { name, group } = ctx.request.body || {};
  if (!name || !group) {
    ctx.status = 400;
    ctx.body = { error: 'Некорректные данные: нужны поля name и group' };
    return;
  }
  const newUser = { id: nextId++, name, group };
  users.push(newUser);
  ctx.status = 201;
  ctx.body = newUser;
});

// PUT /api/users/:id - обновить пользователя
router.put('/api/users/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const user = users.find((u) => u.id === id);
  if (!user) {
    ctx.status = 404;
    ctx.body = { error: 'Пользователь не найден' };
    return;
  }
  const { name, group } = ctx.request.body || {};
  if (!name || !group) {
    ctx.status = 400;
    ctx.body = { error: 'Некорректные данные: нужны поля name и group' };
    return;
  }
  user.name = name;
  user.group = group;
  ctx.body = user;
});

// DELETE /api/users/:id - удалить пользователя
router.delete('/api/users/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const index = users.findIndex((u) => u.id === id);
  if (index === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Пользователь не найден' };
    return;
  }
  users.splice(index, 1);
  ctx.body = { message: 'Пользователь удалён' };
});

app.use(router.routes());
app.use(router.allowedMethods());

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
