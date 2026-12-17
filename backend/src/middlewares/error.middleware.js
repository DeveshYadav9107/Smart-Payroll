import { Prisma } from '@prisma/client';
import { sendError } from '../utils/apiResponse.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'ZodError') {
    const formatted = (err.issues || err.errors || []).map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return sendError(res, {
      statusCode: 400,
      message: 'Validation failed',
      errors: formatted,
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target)
        ? err.meta.target.join(', ')
        : 'record';
      return sendError(res, {
        statusCode: 409,
        message: `Duplicate value already exists for ${target}.`,
        errors: [{ field: target, message: 'Already exists' }],
      });
    }
    if (err.code === 'P2025') {
      return sendError(res, {
        statusCode: 404,
        message: 'Requested record was not found.',
      });
    }
    if (err.code === 'P2003') {
      return sendError(res, {
        statusCode: 400,
        message: 'Invalid reference: related record does not exist.',
      });
    }
  }

  if (
    err?.name === 'JsonWebTokenError' ||
    err?.name === 'TokenExpiredError' ||
    err?.name === 'NotBeforeError'
  ) {
    return sendError(res, {
      statusCode: 401,
      message:
        err.name === 'TokenExpiredError'
          ? 'Token has expired.'
          : 'Invalid authentication token.',
    });
  }

  if (err?.name === 'MulterError') {
    const multerMessage =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the maximum allowed size.'
        : `File upload error: ${err.message}`;
    return sendError(res, {
      statusCode: 400,
      message: multerMessage,
    });
  }

  if (err?.message === 'CORS origin not allowed') {
    return sendError(res, {
      statusCode: 403,
      message: 'Origin not allowed by CORS policy.',
    });
  }

  const statusCode = err?.statusCode || 500;
  const message =
    statusCode === 500 && process.env.NODE_ENV === 'production'
      ? 'Internal Server Error'
      : err?.message || 'Internal Server Error';

  if (statusCode >= 500) {
    console.error('[Error]', err);
  }

  return sendError(res, {
    statusCode,
    message,
    errors: err?.errors || null,
  });
}
