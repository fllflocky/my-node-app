'use strict';

const cache = require('./cache');

const state = { queries: 0, totalTime: 0, errors: 0 };

function record(ms, isError = false) {
  state.queries += 1;
  state.totalTime += ms;
  if (isError) state.errors += 1;
}

function snapshot() {
  return {
    queries: state.queries,
    avgTime: state.queries ? Number((state.totalTime / state.queries).toFixed(2)) : 0,
    errors: state.errors,
    cacheHitRate: cache.stats().hitRate,
  };
}

module.exports = { record, snapshot, state };
