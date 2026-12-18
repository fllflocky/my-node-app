'use strict';

const client = require('prom-client');

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'path', 'status'],
  registers: [register],
});

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_ms',
  help: 'HTTP request duration in ms',
  labelNames: ['method', 'path', 'status'],
  buckets: [5, 10, 25, 50, 100, 250, 500, 1000, 2500],
  registers: [register],
});

function metricsMiddleware() {
  return async (ctx, next) => {
    const start = Date.now();
    try {
      await next();
    } finally {
      const path = ctx._matchedRoute || ctx.path;
      const status = String(ctx.status || 500);
      httpRequestsTotal.inc({ method: ctx.method, path, status });
      httpRequestDuration.observe({ method: ctx.method, path, status }, Date.now() - start);
    }
  };
}

async function metricsHandler(ctx) {
  ctx.set('Content-Type', register.contentType);
  ctx.body = await register.metrics();
}

module.exports = { register, metricsMiddleware, metricsHandler, httpRequestsTotal };
