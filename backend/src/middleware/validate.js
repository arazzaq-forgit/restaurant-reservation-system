const ApiError = require('../utils/ApiError');

// Generic request-validation middleware. Pass a Joi schema for whichever
// parts of the request you want checked: { body, query, params }.
// On failure, responds 400 with every validation message joined together
// (rather than just the first), so the client can fix everything at once.
const validate = (schemas) => (req, res, next) => {
  for (const key of ['body', 'query', 'params']) {
    const schema = schemas[key];
    if (!schema) continue;

    const { error, value } = schema.validate(req[key], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const message = error.details.map((d) => d.message).join('; ');
      return next(new ApiError(400, message));
    }
    req[key] = value;
  }
  next();
};

module.exports = validate;
