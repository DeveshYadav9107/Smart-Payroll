import rateLimit from 'express-rate-limit';

function buildRateLimitResponse(message) {
  return {
    success: false,
    message,
    data: null,
    errors: null,
  };
}

/**
 * Strict limiter: 5 requests / minute per IP for sensitive auth endpoints
 * (login, register, forgot-password, reset-password, verify-otp).
 */
export const authStrictLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: buildRateLimitResponse(
    'Too many authentication attempts. Please wait 1 minute and try again.'
  ),
});

/**
 * General API limiter for /api/v1/* endpoints.
 */
export const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: buildRateLimitResponse(
    'Too many requests from this IP. Please try again later.'
  ),
});
