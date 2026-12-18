'use strict';

// In-memory store for refresh tokens (simple). Also persisted in Mongo user document.
const revoked = new Set();

function revoke(token) {
  if (token) revoked.add(token);
}

function isRevoked(token) {
  return revoked.has(token);
}

module.exports = { revoke, isRevoked };
