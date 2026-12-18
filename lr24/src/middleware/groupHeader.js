'use strict';

const config = require('../config/env');

function groupHeader() {
  return async (ctx, next) => {
    // Node HTTP headers require latin1; expose ASCII form in X-Group and encoded Cyrillic in X-Group-Name.
    ctx.set('X-Group', 'BBMO-01-23');
    ctx.set('X-Group-Name', encodeURIComponent(config.group));
    await next();
  };
}

module.exports = groupHeader;
