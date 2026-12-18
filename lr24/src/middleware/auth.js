'use strict';

const { verifyAccessToken } = require('../services/authService');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

function authMiddleware(required = true) {
  return async (ctx, next) => {
    const header = ctx.get('Authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      if (!required) return next();
      throw new UnauthorizedError('Unauthorized');
    }
    try {
      ctx.state.user = verifyAccessToken(token);
    } catch (err) {
      if (!required) return next();
      if (err.name === 'TokenExpiredError') {
        err.status = 401;
        err.message = 'Token expired, please refresh';
      } else {
        err.status = 401;
        err.message = 'Invalid token';
      }
      throw err;
    }
    await next();
  };
}

function requireRole(...roles) {
  return async (ctx, next) => {
    const user = ctx.state.user;
    if (!user) throw new UnauthorizedError('Unauthorized');
    if (!roles.includes(user.role)) {
      throw new ForbiddenError(`Forbidden: ${roles.join(' or ')} role required`);
    }
    await next();
  };
}

// Allow admin or the resource owner
function requireSelfOrAdmin(paramName = 'id') {
  return async (ctx, next) => {
    const user = ctx.state.user;
    if (!user) throw new UnauthorizedError('Unauthorized');
    if (user.role === 'admin' || String(user.userId) === String(ctx.params[paramName])) {
      return next();
    }
    throw new ForbiddenError('Forbidden: admin or owner required');
  };
}

module.exports = { authMiddleware, requireRole, requireSelfOrAdmin };
