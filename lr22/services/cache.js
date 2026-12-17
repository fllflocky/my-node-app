'use strict';

const TTL_MS = 60 * 1000;
const store = new Map();
let hits = 0;
let misses = 0;

function get(key) {
  const entry = store.get(key);
  if (!entry) {
    misses += 1;
    return undefined;
  }
  if (Date.now() > entry.expires) {
    store.delete(key);
    misses += 1;
    return undefined;
  }
  hits += 1;
  return entry.value;
}

function set(key, value) {
  store.set(key, { value, expires: Date.now() + TTL_MS });
}

function invalidate(prefix) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}

function stats() {
  const total = hits + misses;
  return {
    hits,
    misses,
    keys: store.size,
    ttlSeconds: TTL_MS / 1000,
    hitRate: total ? Number((hits / total).toFixed(2)) : 0,
  };
}

module.exports = { get, set, invalidate, stats, TTL_MS };
