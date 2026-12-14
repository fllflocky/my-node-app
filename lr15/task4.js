const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();
const PORT = 3000;

app.use(bodyParser());

let students = [
  { id: 1, name: '\u0418\u0432\u0430\u043d\u043e\u0432 \u0418\u0432\u0430\u043d', group: '478', course: 2 },
  { id: 2, name: '\u041f\u0435\u0442\u0440\u043e\u0432 \u041f\u0435\u0442\u0440', group: '478', course: 2 },
  { id: 3, name: '\u0421\u0438\u0434\u043e\u0440\u043e\u0432\u0430 \u0410\u043d\u043d\u0430', group: '479', course: 1 }
];
let nextId = 4;

// GET /students - \u0432\u0441\u0435 \u0441\u0442\u0443\u0434\u0435\u043d\u0442\u044b (\u0441 \u0444\u0438\u043b\u044c\u0442\u0440\u0430\u0446\u0438\u0435\u0439 \u043f\u043e \u0433\u0440\u0443\u043f\u043f\u0435)
router.get('/students', (ctx) => {
  const { group } = ctx.query;
  if (group) {
    ctx.body = students.filter((s) => s.group === group);
    return;
  }
  ctx.body = students;
});

// GET /students/:id - \u043e\u0434\u0438\u043d \u0441\u0442\u0443\u0434\u0435\u043d\u0442
router.get('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const student = students.find((s) => s.id === id);
  if (!student) {
    ctx.status = 404;
    ctx.body = { error: '\u0421\u0442\u0443\u0434\u0435\u043d\u0442 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d' };
    return;
  }
  ctx.body = student;
});

// POST /students - \u0434\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0441\u0442\u0443\u0434\u0435\u043d\u0442\u0430
router.post('/students', (ctx) => {
  const { name, group, course } = ctx.request.body || {};
  if (!name || !group || course === undefined) {
    ctx.status = 400;
    ctx.body = { error: '\u041d\u0435 \u0437\u0430\u043f\u043e\u043b\u043d\u0435\u043d\u044b \u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043f\u043e\u043b\u044f: name, group, course' };
    return;
  }
  const newStudent = { id: nextId++, name, group, course: Number(course) };
  students.push(newStudent);
  ctx.status = 201;
  ctx.body = newStudent;
});

// PUT /students/:id - \u043e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u0442\u0443\u0434\u0435\u043d\u0442\u0430
router.put('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const student = students.find((s) => s.id === id);
  if (!student) {
    ctx.status = 404;
    ctx.body = { error: '\u0421\u0442\u0443\u0434\u0435\u043d\u0442 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d' };
    return;
  }
  const { name, group, course } = ctx.request.body || {};
  if (name !== undefined) student.name = name;
  if (group !== undefined) student.group = group;
  if (course !== undefined) student.course = Number(course);
  ctx.body = student;
});

// DELETE /students/:id - \u0443\u0434\u0430\u043b\u0438\u0442\u044c \u0441\u0442\u0443\u0434\u0435\u043d\u0442\u0430
router.delete('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const index = students.findIndex((s) => s.id === id);
  if (index === -1) {
    ctx.status = 404;
    ctx.body = { error: '\u0421\u0442\u0443\u0434\u0435\u043d\u0442 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d' };
    return;
  }
  students.splice(index, 1);
  ctx.body = { message: '\u0421\u0442\u0443\u0434\u0435\u043d\u0442 \u0443\u0434\u0430\u043b\u0451\u043d' };
});

app.use(router.routes());
app.use(router.allowedMethods());

app.listen(PORT, () => {
  console.log(`\u0421\u0435\u0440\u0432\u0435\u0440 \u0437\u0430\u043f\u0443\u0449\u0435\u043d \u043d\u0430 http://localhost:${PORT}`);
});
