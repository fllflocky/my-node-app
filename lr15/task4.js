const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();
const PORT = 3000;

app.use(bodyParser());

let students = [
  { id: 1, name: 'Иванов Иван', group: '478', course: 2 },
  { id: 2, name: 'Петров Петр', group: '478', course: 2 },
  { id: 3, name: 'Сидорова Анна', group: '479', course: 1 }
];
let nextId = 4;

// GET /students - все студенты (с фильтрацией по группе)
router.get('/students', (ctx) => {
  const { group } = ctx.query;
  if (group) {
    ctx.body = students.filter((s) => s.group === group);
    return;
  }
  ctx.body = students;
});

// GET /students/:id - один студент
router.get('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const student = students.find((s) => s.id === id);
  if (!student) {
    ctx.status = 404;
    ctx.body = { error: 'Студент не найден' };
    return;
  }
  ctx.body = student;
});

// POST /students - добавить студента
router.post('/students', (ctx) => {
  const { name, group, course } = ctx.request.body || {};
  if (!name || !group || course === undefined) {
    ctx.status = 400;
    ctx.body = { error: 'Не заполнены обязательные поля: name, group, course' };
    return;
  }
  const newStudent = { id: nextId++, name, group, course: Number(course) };
  students.push(newStudent);
  ctx.status = 201;
  ctx.body = newStudent;
});

// PUT /students/:id - обновить студента
router.put('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const student = students.find((s) => s.id === id);
  if (!student) {
    ctx.status = 404;
    ctx.body = { error: 'Студент не найден' };
    return;
  }
  const { name, group, course } = ctx.request.body || {};
  if (name !== undefined) student.name = name;
  if (group !== undefined) student.group = group;
  if (course !== undefined) student.course = Number(course);
  ctx.body = student;
});

// DELETE /students/:id - удалить студента
router.delete('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const index = students.findIndex((s) => s.id === id);
  if (index === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Студент не найден' };
    return;
  }
  students.splice(index, 1);
  ctx.body = { message: 'Студент удалён' };
});

app.use(router.routes());
app.use(router.allowedMethods());

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
