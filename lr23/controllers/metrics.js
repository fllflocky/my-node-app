'use strict';

const metrics = require('../services/metrics');
const cache = require('../services/cache');

async function get(ctx) {
  ctx.body = {
    ...metrics.snapshot(),
    cache: cache.stats(),
  };
}

module.exports = { get };
