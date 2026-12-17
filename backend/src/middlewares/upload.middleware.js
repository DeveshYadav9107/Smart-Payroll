import multer from 'multer';
import { AppError } from './error.middleware.js';

const DEFAULT_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const LOGO_MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const DEFAULT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const DOCUMENT_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

/**
 * Factory for in-memory Multer uploaders (zero local disk writes).
 */
export function createMemoryUpload({
  allowedMimeTypes = DEFAULT_MIME_TYPES,
  maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
  invalidTypeMessage = 'Unsupported file type.',
} = {}) {
  const allowedSet = new Set(allowedMimeTypes);

  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxFileSizeBytes,
    },
    fileFilter(_req, file, cb) {
      if (!allowedSet.has(file.mimetype)) {
        return cb(new AppError(invalidTypeMessage, 400));
      }
      return cb(null, true);
    },
  });
}

export const uploadMemory = createMemoryUpload({
  allowedMimeTypes: DEFAULT_MIME_TYPES,
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  invalidTypeMessage: 'Unsupported file type. Allowed types: JPEG, PNG, WEBP, PDF.',
});

export const uploadLogoMemory = createMemoryUpload({
  allowedMimeTypes: IMAGE_MIME_TYPES,
  maxFileSizeBytes: LOGO_MAX_FILE_SIZE_BYTES,
  invalidTypeMessage: 'Unsupported image format. Allowed types: PNG, JPEG, WEBP (max 2 MB).',
});

export const uploadDocumentMemory = createMemoryUpload({
  allowedMimeTypes: DOCUMENT_MIME_TYPES,
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  invalidTypeMessage: 'Unsupported document format. Allowed types: PDF, JPEG, PNG (max 5 MB).',
});

export const uploadQrMemory = createMemoryUpload({
  allowedMimeTypes: IMAGE_MIME_TYPES,
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  invalidTypeMessage: 'Unsupported QR image format. Allowed types: PNG, JPEG, WEBP (max 5 MB).',
});
