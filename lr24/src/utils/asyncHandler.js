'use strict';

function asyncHandler(fn) {
  return async (ctx, next) => {
    await fn(ctx, next);
  };
}

module.exports = asyncHandler;
