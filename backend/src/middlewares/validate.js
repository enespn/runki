const AppError = require("../utils/AppError");

// Validates req[source] (default: body) with a zod schema and replaces it with the parsed data.
module.exports =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const msg = result.error.issues
        .map((i) => `${i.path.join(".") || source}: ${i.message}`)
        .join("; ");
      return next(new AppError(msg, 400));
    }
    // Express 5: req.query is a getter-only property, so redefine it instead of assigning.
    Object.defineProperty(req, source, { value: result.data, writable: true, configurable: true, enumerable: true });
    next();
  };
