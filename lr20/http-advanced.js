const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const HTTP_PORT = process.env.PORT || 3000;
const HTTPS_PORT = process.env.HTTPS_PORT || 3443;
const GROUP = 'ББМО-01-23';
const GROUP_HEADER = 'BBMO-01-23';
const PUBLIC_DIR = path.join(__dirname, 'public');
const ACCESS_LOG = path.join(__dirname, 'access.log');

const metrics = {
  group: GROUP,
  total: 0,
  byMethod: {},
  byStatus: {},
  startedAt: Date.now()
};

const cache = new Map(); // key -> { body, contentType, etag, mtime, expiresAt }

function logAccess(method, urlPath, statusCode) {
  const line = `[${new Date().toLocaleString('ru-RU')}] [${GROUP}] ${method} ${urlPath} ${statusCode}\n`;
  fs.appendFileSync(ACCESS_LOG, line, 'utf8');
  console.log(line.trim());
}

function updateMetrics(method, statusCode) {
  metrics.total += 1;
  metrics.byMethod[method] = (metrics.byMethod[method] || 0) + 1;
  metrics.byStatus[String(statusCode)] = (metrics.byStatus[String(statusCode)] || 0) + 1;
}

function send(res, statusCode, headers, body) {
  res.writeHead(statusCode, { 'X-Group': GROUP_HEADER, ...headers });
  res.end(body);
}

function sendJson(res, statusCode, data, extraHeaders = {}) {
  send(res, statusCode, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders }, JSON.stringify(data, null, 2));
}

function getMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.txt': 'text/plain; charset=utf-8'
  };
  return map[ext] || 'application/octet-stream';
}

function safePublicPath(requestPath) {
  const decoded = decodeURIComponent(requestPath);
  const relative = decoded.replace(/^\/static\/?/, '');

  // Явная защита от path traversal
  if (relative.includes('..')) {
    return { error: 'traversal' };
  }

  const normalized = path.normalize(relative);
  const fullPath = path.resolve(PUBLIC_DIR, normalized);
  const publicRoot = path.resolve(PUBLIC_DIR);
  if (!fullPath.startsWith(publicRoot + path.sep) && fullPath !== publicRoot) {
    return { error: 'traversal' };
  }
  return { path: fullPath };
}

// -------------------- middleware --------------------
const middlewares = [];

middlewares.push(function logger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    updateMetrics(req.method, res.statusCode);
    logAccess(req.method, req.url, res.statusCode);
  });
  req.requestTimeMs = () => Date.now() - start;
  next();
});

middlewares.push(function securityHeaders(req, res, next) {
  res.setHeader('X-Powered-By', 'Node.js');
  next();
});

middlewares.push(function staticFiles(req, res, next) {
  if (req.method !== 'GET' || !req.url.startsWith('/static')) return next();

  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const resolved = safePublicPath(urlObj.pathname);
  if (!resolved || resolved.error) {
    return sendJson(res, 403, { error: 'Forbidden', message: 'Path traversal blocked' });
  }
  const filePath = resolved.path;

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      return sendJson(res, 404, { error: 'Not Found', file: urlObj.pathname });
    }

    const etag = `"${crypto.createHash('sha1').update(`${stat.size}-${stat.mtimeMs}`).digest('hex')}"`;
    const lastModified = stat.mtime.toUTCString();
    const cacheControl = 'public, max-age=60';

    if (req.headers['if-none-match'] === etag || req.headers['if-modified-since'] === lastModified) {
      return send(res, 304, { ETag: etag, 'Last-Modified': lastModified, 'Cache-Control': cacheControl }, '');
    }

    const cacheKey = filePath;
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now() && cached.etag === etag) {
      return send(res, 200, {
        'Content-Type': cached.contentType,
        'Cache-Control': cacheControl,
        ETag: etag,
        'Last-Modified': lastModified,
        'X-Cache': 'HIT'
      }, cached.body);
    }

    fs.readFile(filePath, (readErr, body) => {
      if (readErr) {
        return sendJson(res, 500, { error: 'File read error' });
      }

      cache.set(cacheKey, {
        body,
        contentType: getMime(filePath),
        etag,
        mtime: stat.mtimeMs,
        expiresAt: Date.now() + 60_000
      });

      return send(res, 200, {
        'Content-Type': getMime(filePath),
        'Cache-Control': cacheControl,
        ETag: etag,
        'Last-Modified': lastModified,
        'X-Cache': 'MISS'
      }, body);
    });
  });
});

middlewares.push(function routes(req, res, next) {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && urlObj.pathname === '/') {
    return send(res, 200, { 'Content-Type': 'text/html; charset=utf-8' },
      `<h1>ЛР20: HTTP сервер (ББМО-01-23)</h1>
       <ul>
         <li><a href="/static/index.html">/static/index.html</a></li>
         <li><a href="/metrics">/metrics</a></li>
         <li><a href="/stream">/stream</a></li>
       </ul>`);
  }

  if (req.method === 'GET' && urlObj.pathname === '/metrics') {
    return sendJson(res, 200, {
      ...metrics,
      uptime: Math.floor((Date.now() - metrics.startedAt) / 1000),
      cacheEntries: cache.size
    });
  }

  if (req.method === 'GET' && urlObj.pathname === '/stream') {
    const filePath = path.join(__dirname, 'big-demo.txt');
    if (!fs.existsSync(filePath)) {
      // создаём файл ~2MB для демонстрации стриминга
      const chunk = `LR20 stream demo ${GROUP} ${'x'.repeat(200)}\n`;
      const repeats = Math.ceil((2 * 1024 * 1024) / chunk.length);
      fs.writeFileSync(filePath, chunk.repeat(repeats), 'utf8');
    }

    const stat = fs.statSync(filePath);
    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Length': stat.size,
      'X-Group': GROUP_HEADER
    });

    const stream = fs.createReadStream(filePath);
    stream.on('error', (err) => {
      if (!res.headersSent) sendJson(res, 500, { error: 'Stream error', message: err.message });
      else res.destroy(err);
    });
    stream.pipe(res);
    return;
  }

  if (req.method === 'GET' && urlObj.pathname === '/error') {
    throw new Error('Тестовая ошибка middleware');
  }

  next();
});

middlewares.push(function notFound(req, res) {
  sendJson(res, 404, { error: 'Not Found', path: req.url });
});

function runMiddlewares(req, res) {
  let index = 0;

  function next(err) {
    if (err) {
      console.error('[ERROR]', err.message);
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'Internal Server Error', message: err.message });
      } else {
        res.destroy(err);
      }
      return;
    }

    const mw = middlewares[index++];
    if (!mw) return;
    try {
      mw(req, res, next);
    } catch (e) {
      next(e);
    }
  }

  next();
}

const httpServer = http.createServer(runMiddlewares);

let httpsServer = null;
try {
  const key = fs.readFileSync(path.join(__dirname, 'cert', 'key.pem'));
  const cert = fs.readFileSync(path.join(__dirname, 'cert', 'cert.pem'));
  httpsServer = https.createServer({ key, cert }, runMiddlewares);
} catch (err) {
  console.log('[WARN] HTTPS не запущен: нет сертификатов в cert/key.pem и cert/cert.pem');
}

httpServer.on('clientError', (err, socket) => {
  console.error('[clientError]', err.message);
  if (socket.writable) {
    socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  }
});

if (httpsServer) {
  httpsServer.on('clientError', (err, socket) => {
    console.error('[clientError:https]', err.message);
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  });
}

httpServer.listen(HTTP_PORT, () => {
  console.log(`[INFO] HTTP-сервер запущен на порту ${HTTP_PORT}`);
  console.log(`[INFO] Группа: ${GROUP}`);
});

if (httpsServer) {
  httpsServer.listen(HTTPS_PORT, () => {
    console.log(`[INFO] HTTPS-сервер запущен на порту ${HTTPS_PORT}`);
  });
}

function shutdown(signal) {
  console.log(`\n[INFO] Получен сигнал ${signal}. Завершение...`);
  httpServer.close(() => {
    console.log('[INFO] HTTP-сервер остановлен');
    if (httpsServer) {
      httpsServer.close(() => {
        console.log('[INFO] HTTPS-сервер остановлен');
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
