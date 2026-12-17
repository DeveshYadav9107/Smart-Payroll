import { sendError } from '../utils/apiResponse.js';

/**
 * Validates req[source] against a Zod schema (stripping unknown keys by default)
 * and returns clean field-level validation errors on failure.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const formattedErrors = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));

      return sendError(res, {
        statusCode: 400,
        message: 'Validation failed',
        errors: formattedErrors,
      });
    }

    if (source === 'body') {
      req.body = result.data;
    } else {
      req.validated = req.validated || {};
      req.validated[source] = result.data;
    }

    return next();
  };
}
