const http = require('http');
const url = require('url');

const PORT = process.env.PORT || 3000;
const GROUP = 'ББМО-01-23';
const GROUP_HEADER = 'BBMO-01-23';

function sendJson(res, statusCode, data, extraHeaders = {}) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Powered-By': 'Node.js',
    'X-Group': GROUP_HEADER,
    'Cache-Control': 'no-cache',
    ...extraHeaders
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const path = parsed.pathname;

  if (req.method === 'GET' && path === '/headers') {
    return sendJson(res, 200, {
      headers: req.headers,
      method: req.method,
      url: req.url,
      httpVersion: req.httpVersion
    });
  }

  if (req.method === 'GET' && path === '/headers/set') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Powered-By', 'Node.js');
    res.setHeader('X-Group', GROUP_HEADER);
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('X-Custom-Demo', 'LR20');
    res.statusCode = 200;
    return res.end('<h1>Заголовки установлены</h1><p>Проверьте через curl -I</p>');
  }

  if (req.method === 'GET' && path === '/headers/check') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Powered-By', 'Node.js');
    res.setHeader('X-Group', GROUP_HEADER);
    res.setHeader('Cache-Control', 'no-cache');

    const result = {
      hasContentType: res.hasHeader('Content-Type'),
      hasXGroup: res.hasHeader('X-Group'),
      hasUnknown: res.hasHeader('X-Unknown')
    };

    // Демонстрация getHeader/removeHeader
    result.contentTypeValue = res.getHeader('Content-Type');
    res.setHeader('X-Temp', 'temp-value');
    result.hasTempBeforeRemove = res.hasHeader('X-Temp');
    res.removeHeader('X-Temp');
    result.hasTempAfterRemove = res.hasHeader('X-Temp');

    res.statusCode = 200;
    return res.end(JSON.stringify(result, null, 2));
  }

  sendJson(res, 404, { error: 'Not Found', path });
});

server.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});
