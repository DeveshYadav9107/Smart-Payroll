/**
 * Standard API response envelope: { success, message, data, errors }
 */
export function sendSuccess(res, { statusCode = 200, message = 'Success', data = null } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    errors: null,
  });
}

export function sendError(
  res,
  { statusCode = 500, message = 'Internal Server Error', errors = null, data = null } = {}
) {
  return res.status(statusCode).json({
    success: false,
    message,
    data,
    errors,
  });
}
