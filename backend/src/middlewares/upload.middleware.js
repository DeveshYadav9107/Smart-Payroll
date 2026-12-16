import multer from 'multer';
import { AppError } from './error.middleware.js';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

/**
 * Strictly uses multer.memoryStorage() so uploaded files never touch local disk.
 * Buffers are streamed directly to S3 / Cloudflare R2 via config/storage.js.
 */
export const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError(
          'Unsupported file type. Allowed types: JPEG, PNG, WEBP, PDF.',
          400
        )
      );
    }
    return cb(null, true);
  },
});
