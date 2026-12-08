/**
 * Validates req.body, req.query, and req.params against Zod schemas.
 * Accepts either a combined { body, query, params } object or a direct Zod schema for req.body.
 */
function validate(schema) {
  return (req, _res, next) => {
    try {
      if (typeof schema.parse === 'function') {
        req.body = schema.parse(req.body);
      } else {
        if (schema.body) req.body = schema.body.parse(req.body);
        if (schema.query) req.query = schema.query.parse(req.query);
        if (schema.params) req.params = schema.params.parse(req.params);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = validate;
