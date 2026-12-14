const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();
const PORT = 3000;

app.use(bodyParser());

// Middleware \u043e\u0431\u0440\u0430\u0431\u043e\u0442\u043a\u0438 \u043e\u0448\u0438\u0431\u043e\u043a
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    ctx.status = err.status || 500;
    ctx.body = { error: err.message || '\u0412\u043d\u0443\u0442\u0440\u0435\u043d\u043d\u044f\u044f \u043e\u0448\u0438\u0431\u043a\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430', status: ctx.status };
  }
});

// Middleware \u043b\u043e\u0433\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u044f
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  const time = new Date().toLocaleString('ru-RU');
  console.log(`[${time}] ${ctx.method} ${ctx.url} - ${ms}ms`);
});

// 1. \u0413\u0435\u043d\u0435\u0440\u0430\u0446\u0438\u044f \u0434\u0430\u043d\u043d\u044b\u0445 \u043d\u0430 \u043e\u0441\u043d\u043e\u0432\u0435 \u043d\u043e\u043c\u0435\u0440\u0430 \u0433\u0440\u0443\u043f\u043f\u044b 478
function generateStudents() {
  const firstNames = [
    '\u0410\u043b\u0435\u043a\u0441\u0435\u0439', '\u0410\u043d\u043d\u0430', '\u0418\u0432\u0430\u043d', '\u041c\u0430\u0440\u0438\u044f', '\u041f\u0435\u0442\u0440', '\u0415\u043b\u0435\u043d\u0430', '\u0414\u043c\u0438\u0442\u0440\u0438\u0439', '\u041e\u043b\u044c\u0433\u0430', '\u0421\u0435\u0440\u0433\u0435\u0439', '\u041d\u0430\u0442\u0430\u043b\u044c\u044f',
    '\u0410\u043d\u0434\u0440\u0435\u0439', '\u0422\u0430\u0442\u044c\u044f\u043d\u0430', '\u041d\u0438\u043a\u0438\u0442\u0430', '\u0415\u043a\u0430\u0442\u0435\u0440\u0438\u043d\u0430', '\u0410\u043b\u0435\u043a\u0441\u0430\u043d\u0434\u0440', '\u0418\u0440\u0438\u043d\u0430', '\u041c\u0430\u043a\u0441\u0438\u043c', '\u0421\u0432\u0435\u0442\u043b\u0430\u043d\u0430', '\u0412\u043b\u0430\u0434\u0438\u043c\u0438\u0440', '\u042e\u043b\u0438\u044f'
  ];
  const lastNames = [
    '\u0418\u0432\u0430\u043d\u043e\u0432', '\u041f\u0435\u0442\u0440\u043e\u0432', '\u0421\u0438\u0434\u043e\u0440\u043e\u0432', '\u0421\u043c\u0438\u0440\u043d\u043e\u0432', '\u041a\u0443\u0437\u043d\u0435\u0446\u043e\u0432', '\u041f\u043e\u043f\u043e\u0432', '\u0412\u0430\u0441\u0438\u043b\u044c\u0435\u0432', '\u0421\u043e\u043a\u043e\u043b\u043e\u0432', '\u041c\u0438\u0445\u0430\u0439\u043b\u043e\u0432', '\u041d\u043e\u0432\u0438\u043a\u043e\u0432',
    '\u0424\u0435\u0434\u043e\u0440\u043e\u0432', '\u041c\u043e\u0440\u043e\u0437\u043e\u0432', '\u0412\u043e\u043b\u043a\u043e\u0432', '\u0410\u043b\u0435\u043a\u0441\u0435\u0435\u0432', '\u041b\u0435\u0431\u0435\u0434\u0435\u0432', '\u0421\u0435\u043c\u0435\u043d\u043e\u0432', '\u0415\u0433\u043e\u0440\u043e\u0432', '\u041f\u0430\u0432\u043b\u043e\u0432', '\u041a\u043e\u0437\u043b\u043e\u0432', '\u0421\u0442\u0435\u043f\u0430\u043d\u043e\u0432'
  ];
  const groups = ['478', '479', '480'];

  const students = [];
  // \u0418\u0441\u043f\u043e\u043b\u044c\u0437\u0443\u0435\u043c \u0446\u0438\u0444\u0440\u044b \u0438\u0437 \u043d\u043e\u043c\u0435\u0440\u0430 \u0433\u0440\u0443\u043f\u043f\u044b 478 (4, 78) \u0434\u043b\u044f \u0434\u0435\u0442\u0435\u0440\u043c\u0438\u043d\u0438\u0440\u043e\u0432\u0430\u043d\u043d\u043e\u0439 \u0433\u0435\u043d\u0435\u0440\u0430\u0446\u0438\u0438
  const groupSeedA = 4;
  const groupSeedB = 78;

  for (let i = 0; i < 50; i++) {
    const firstName = firstNames[(i + groupSeedA) % firstNames.length];
    const lastName = lastNames[(i * 2 + groupSeedB) % lastNames.length];
    const group = groups[(i + groupSeedA) % groups.length];
    const course = ((i + groupSeedB) % 4) + 1; // 1-4
    students.push({
      id: i + 1,
      name: `${lastName} ${firstName}`,
      group,
      course
    });
  }
  return students;
}

let students = generateStudents();
let nextId = students.length + 1;

// 2-4. GET /students \u0441 \u043f\u0430\u0433\u0438\u043d\u0430\u0446\u0438\u0435\u0439, \u0441\u043e\u0440\u0442\u0438\u0440\u043e\u0432\u043a\u043e\u0439 \u0438 \u043f\u043e\u0438\u0441\u043a\u043e\u043c
router.get('/students', (ctx) => {
  let result = [...students];

  // \u041f\u043e\u0438\u0441\u043a \u043f\u043e \u0438\u043c\u0435\u043d\u0438 (\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u043e\u043d\u0435\u0437\u0430\u0432\u0438\u0441\u0438\u043c\u044b\u0439)
  const { search, sort } = ctx.query;
  if (search) {
    const q = String(search).toLowerCase();
    result = result.filter((s) => s.name.toLowerCase().includes(q));
  }

  // \u0421\u043e\u0440\u0442\u0438\u0440\u043e\u0432\u043a\u0430
  if (sort === 'name') {
    result.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  } else if (sort === '-name') {
    result.sort((a, b) => b.name.localeCompare(a.name, 'ru'));
  } else if (sort === 'course') {
    result.sort((a, b) => a.course - b.course);
  }

  const total = result.length;
  const limit = ctx.query.limit !== undefined ? Number(ctx.query.limit) : 10;
  const offset = ctx.query.offset !== undefined ? Number(ctx.query.offset) : 0;

  const paged = result.slice(offset, offset + limit);

  ctx.body = {
    total,
    limit,
    offset,
    data: paged
  };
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
  if (!name || !group || course === undefined || String(name).trim() === '' || String(group).trim() === '') {
    ctx.status = 400;
    ctx.body = { error: '\u041d\u0435\u043a\u043e\u0440\u0440\u0435\u043a\u0442\u043d\u044b\u0435 \u0434\u0430\u043d\u043d\u044b\u0435: \u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043f\u043e\u043b\u044f name, group, course' };
    return;
  }
  const courseNum = Number(course);
  if (Number.isNaN(courseNum) || courseNum < 1 || courseNum > 6) {
    ctx.status = 400;
    ctx.body = { error: '\u041f\u043e\u043b\u0435 course \u0434\u043e\u043b\u0436\u043d\u043e \u0431\u044b\u0442\u044c \u0447\u0438\u0441\u043b\u043e\u043c \u043e\u0442 1 \u0434\u043e 6' };
    return;
  }
  const newStudent = { id: nextId++, name: String(name).trim(), group: String(group).trim(), course: courseNum };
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
  if (name !== undefined) {
    if (String(name).trim() === '') {
      ctx.status = 400;
      ctx.body = { error: '\u0418\u043c\u044f \u043d\u0435 \u043c\u043e\u0436\u0435\u0442 \u0431\u044b\u0442\u044c \u043f\u0443\u0441\u0442\u044b\u043c' };
      return;
    }
    student.name = String(name).trim();
  }
  if (group !== undefined) {
    if (String(group).trim() === '') {
      ctx.status = 400;
      ctx.body = { error: '\u0413\u0440\u0443\u043f\u043f\u0430 \u043d\u0435 \u043c\u043e\u0436\u0435\u0442 \u0431\u044b\u0442\u044c \u043f\u0443\u0441\u0442\u043e\u0439' };
      return;
    }
    student.group = String(group).trim();
  }
  if (course !== undefined) {
    const courseNum = Number(course);
    if (Number.isNaN(courseNum) || courseNum < 1 || courseNum > 6) {
      ctx.status = 400;
      ctx.body = { error: '\u041f\u043e\u043b\u0435 course \u0434\u043e\u043b\u0436\u043d\u043e \u0431\u044b\u0442\u044c \u0447\u0438\u0441\u043b\u043e\u043c \u043e\u0442 1 \u0434\u043e 6' };
      return;
    }
    student.course = courseNum;
  }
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
  console.log(`\u0421\u0433\u0435\u043d\u0435\u0440\u0438\u0440\u043e\u0432\u0430\u043d\u043e \u0441\u0442\u0443\u0434\u0435\u043d\u0442\u043e\u0432: ${students.length}`);
});
