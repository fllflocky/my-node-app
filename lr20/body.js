const http = require('http');
const querystring = require('querystring');

const PORT = process.env.PORT || 3000;
const GROUP = 'ББМО-01-23';
const GROUP_HEADER = 'BBMO-01-23';
const MAX_BODY_SIZE = 1024 * 1024; // 1 MB

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8', 'X-Group': GROUP_HEADER });
  res.end(JSON.stringify(data, null, 2));
}

function readBody(req, res, callback) {
  const chunks = [];
  let size = 0;
  let tooLarge = false;

  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > MAX_BODY_SIZE) {
      tooLarge = true;
      res.writeHead(413, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Group': GROUP_HEADER });
      res.end('413 Payload Too Large');
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });

  req.on('end', () => {
    if (tooLarge) return;
    const buffer = Buffer.concat(chunks);
    console.log(`[${new Date().toLocaleString('ru-RU')}] ${req.method} ${req.url} body=${buffer.length} bytes`);
    callback(buffer);
  });

  req.on('error', (err) => {
    if (tooLarge) return;
    sendJson(res, 400, { error: 'Ошибка чтения тела запроса', message: err.message });
  });
}

const server = http.createServer((req, res) => {
  const { method, url } = req;

  if (method === 'POST' && url === '/echo') {
    return readBody(req, res, (buffer) => {
      const contentType = (req.headers['content-type'] || '').split(';')[0].trim();

      if (contentType === 'application/json') {
        try {
          const data = JSON.parse(buffer.toString('utf8') || '{}');
          if (data && typeof data === 'object' && !Array.isArray(data)) {
            data.group = GROUP;
          }
          return sendJson(res, 200, data);
        } catch (err) {
          return sendJson(res, 400, { error: 'Некорректный JSON' });
        }
      }

      if (contentType === 'application/x-www-form-urlencoded') {
        const data = querystring.parse(buffer.toString('utf8'));
        data.group = GROUP;
        return sendJson(res, 200, data);
      }

      if (contentType === 'text/plain' || contentType === '') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Group': GROUP_HEADER });
        return res.end(buffer.toString('utf8'));
      }

      // application/octet-stream и прочее — возвращаем как есть
      res.writeHead(200, { 'Content-Type': contentType || 'application/octet-stream', 'X-Group': GROUP_HEADER });
      return res.end(buffer);
    });
  }

  if (method === 'POST' && url === '/form') {
    return readBody(req, res, (buffer) => {
      const contentType = (req.headers['content-type'] || '').split(';')[0].trim();
      let data;

      if (contentType === 'application/json') {
        try {
          data = JSON.parse(buffer.toString('utf8') || '{}');
        } catch (err) {
          return sendJson(res, 400, { error: 'Некорректный JSON' });
        }
      } else {
        data = querystring.parse(buffer.toString('utf8'));
      }

      return sendJson(res, 200, data);
    });
  }

  sendJson(res, 404, { error: 'Not Found' });
});

server.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});
