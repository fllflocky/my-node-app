const http = require('http');

const PORT = process.env.PORT || 3000;
const GROUP = 'ББМО-01-23';
const GROUP_HEADER = 'BBMO-01-23';

let students = [
  { id: 1, name: 'Иван', group: GROUP },
  { id: 2, name: 'Мария', group: GROUP }
];
let nextId = 3;

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8', 'X-Group': GROUP_HEADER });
  res.end(JSON.stringify(data, null, 2));
}

function readBody(req, res, callback) {
  const chunks = [];
  let size = 0;
  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > 1024 * 1024) {
      res.writeHead(413, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('413 Payload Too Large');
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });
  req.on('end', () => {
    if (res.writableEnded) return;
    callback(Buffer.concat(chunks).toString('utf8'));
  });
  req.on('error', () => {
    if (!res.writableEnded) sendJson(res, 400, { error: 'Ошибка чтения тела' });
  });
}

function matchPath(pattern, pathname) {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;

  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    const p = patternParts[i];
    const v = pathParts[i];
    if (p.startsWith(':')) {
      params[p.slice(1)] = decodeURIComponent(v);
    } else if (p !== v) {
      return null;
    }
  }
  return params;
}

const routes = [
  {
    method: 'GET',
    pattern: '/api/students',
    handler: (req, res, ctx) => {
      const group = ctx.query.get('group');
      const limit = ctx.query.get('limit');
      let result = [...students];
      if (group) result = result.filter((s) => s.group === group);
      if (limit) result = result.slice(0, Number(limit) || result.length);
      return sendJson(res, 200, result);
    }
  },
  {
    method: 'GET',
    pattern: '/api/students/:id',
    handler: (req, res, ctx) => {
      const id = Number(ctx.params.id);
      const student = students.find((s) => s.id === id);
      if (!student) return sendJson(res, 404, { error: 'Студент не найден' });
      return sendJson(res, 200, student);
    }
  },
  {
    method: 'POST',
    pattern: '/api/students',
    handler: (req, res) => {
      readBody(req, res, (raw) => {
        let data;
        try {
          data = JSON.parse(raw || '{}');
        } catch (e) {
          return sendJson(res, 400, { error: 'Некорректный JSON' });
        }
        if (!data.name || String(data.name).trim() === '') {
          return sendJson(res, 400, { error: 'Поле name обязательно' });
        }
        const student = {
          id: nextId++,
          name: String(data.name).trim(),
          group: data.group ? String(data.group).trim() : GROUP
        };
        students.push(student);
        return sendJson(res, 201, student);
      });
    }
  },
  {
    method: 'PUT',
    pattern: '/api/students/:id',
    handler: (req, res, ctx) => {
      const id = Number(ctx.params.id);
      const student = students.find((s) => s.id === id);
      if (!student) return sendJson(res, 404, { error: 'Студент не найден' });

      readBody(req, res, (raw) => {
        let data;
        try {
          data = JSON.parse(raw || '{}');
        } catch (e) {
          return sendJson(res, 400, { error: 'Некорректный JSON' });
        }
        if (data.name !== undefined) student.name = String(data.name).trim();
        if (data.group !== undefined) student.group = String(data.group).trim();
        return sendJson(res, 200, student);
      });
    }
  },
  {
    method: 'DELETE',
    pattern: '/api/students/:id',
    handler: (req, res, ctx) => {
      const id = Number(ctx.params.id);
      const index = students.findIndex((s) => s.id === id);
      if (index === -1) return sendJson(res, 404, { error: 'Студент не найден' });
      students.splice(index, 1);
      return sendJson(res, 200, { deleted: true, id });
    }
  }
];

const server = http.createServer((req, res) => {
  const fullUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = fullUrl.pathname;
  const query = fullUrl.searchParams;

  let matchedAny = false;
  let methodAllowed = false;
  let matchedRoute = null;
  let params = null;

  for (const route of routes) {
    const p = matchPath(route.pattern, pathname);
    if (p) {
      matchedAny = true;
      if (route.method === req.method) {
        methodAllowed = true;
        matchedRoute = route;
        params = p;
        break;
      }
    }
  }

  res.on('finish', () => {
    const time = new Date().toLocaleString('ru-RU');
    console.log(`[${time}] [${GROUP}] ${req.method} ${req.url} ${res.statusCode}`);
  });

  if (!matchedAny) {
    return sendJson(res, 404, { error: 'Not Found', path: pathname });
  }

  if (!methodAllowed) {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': routes.filter(r => matchPath(r.pattern, pathname)).map(r => r.method).join(', '), 'X-Group': GROUP_HEADER });
    return res.end('405 Method Not Allowed');
  }

  return matchedRoute.handler(req, res, { params, query, pathname });
});

server.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});
