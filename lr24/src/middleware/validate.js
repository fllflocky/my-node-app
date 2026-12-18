'use strict';

const { ValidationError } = require('../utils/errors');
const sanitize = require('../utils/sanitize');

function validate(schema, property = 'body') {
  return async (ctx, next) => {
    const source = property === 'query' ? { ...ctx.query } : ctx.request.body;
    const clean = sanitize(source);
    const { error, value } = schema.validate(clean, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) {
      throw new ValidationError('Validation failed', error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      })));
    }
    if (property === 'query') ctx.state.query = value;
    else ctx.request.body = value;
    await next();
  };
}

module.exports = validate;
