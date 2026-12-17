import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { deleteObject, uploadBuffer } from '../../config/storage.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { signOptionalObjectUrl } from '../payments/payment.service.js';

const HAPPENING_MIME_CONFIG = {
  'image/jpeg': { ext: 'jpg', mediaType: 'IMAGE', maxBytes: 10 * 1024 * 1024 },
  'image/png': { ext: 'png', mediaType: 'IMAGE', maxBytes: 10 * 1024 * 1024 },
  'image/webp': { ext: 'webp', mediaType: 'IMAGE', maxBytes: 10 * 1024 * 1024 },
  'video/mp4': { ext: 'mp4', mediaType: 'VIDEO', maxBytes: 25 * 1024 * 1024 },
  'video/webm': { ext: 'webm', mediaType: 'VIDEO', maxBytes: 25 * 1024 * 1024 },
};

async function serializeHappening(item) {
  const mediaUrl = await signOptionalObjectUrl(item.mediaKey, 300);
  return {
    ...item,
    mediaUrl,
  };
}

async function processUploadedMedia(file, existingMediaKey = null) {
  if (!file) return null;
  const spec = HAPPENING_MIME_CONFIG[file.mimetype];
  if (!spec) {
    throw new AppError(
      'Unsupported media format. Allowed: PNG, JPEG, WEBP, MP4, WEBM.',
      400
    );
  }
  if (file.size > spec.maxBytes) {
    const limitMb = Math.round(spec.maxBytes / (1024 * 1024));
    throw new AppError(
      `${spec.mediaType === 'IMAGE' ? 'Image' : 'Video'} must not exceed ${limitMb} MB.`,
      400
    );
  }

  const key = `happenings/${crypto.randomUUID()}.${spec.ext}`;
  await uploadBuffer({
    buffer: file.buffer,
    key,
    contentType: file.mimetype,
    metadata: { originalName: file.originalname || 'happening-media' },
  });

  if (existingMediaKey) {
    try {
      await deleteObject(existingMediaKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Old Happening Media]', err.message);
    }
  }

  return { mediaKey: key, mediaType: spec.mediaType };
}

export async function listAdminHappenings() {
  const rows = await prisma.happening.findMany({
    orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
  });
  return Promise.all(rows.map(serializeHappening));
}

export async function listPublishedHappenings() {
  const rows = await prisma.happening.findMany({
    where: { isPublished: true },
    orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
  });
  return Promise.all(rows.map(serializeHappening));
}

export async function createHappening(adminId, payload, file) {
  const uploaded = await processUploadedMedia(file, null);

  let mediaType = 'NONE';
  if (uploaded) {
    mediaType = uploaded.mediaType;
  } else if (payload.externalMediaUrl) {
    mediaType = 'VIDEO';
  }

  const created = await prisma.happening.create({
    data: {
      title: payload.title,
      description: payload.description,
      category: payload.category || 'ACHIEVEMENT',
      mediaType,
      mediaKey: uploaded?.mediaKey || null,
      externalMediaUrl: payload.externalMediaUrl || null,
      eventDate: payload.eventDate || new Date(),
      isPublished: payload.isPublished !== false,
      createdByAdminId: adminId,
    },
  });

  return serializeHappening(created);
}

export async function updateHappening(id, payload, file) {
  const existing = await prisma.happening.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Happening record not found.', 404);
  }

  const uploaded = await processUploadedMedia(file, existing.mediaKey);
  const nextMediaKey = uploaded ? uploaded.mediaKey : existing.mediaKey;
  const nextExternalUrl =
    payload.externalMediaUrl !== undefined
      ? payload.externalMediaUrl
      : existing.externalMediaUrl;

  let nextMediaType = existing.mediaType;
  if (uploaded) {
    nextMediaType = uploaded.mediaType;
  } else if (!nextMediaKey) {
    nextMediaType = nextExternalUrl ? 'VIDEO' : 'NONE';
  }

  const updated = await prisma.happening.update({
    where: { id },
    data: {
      title: payload.title,
      description: payload.description,
      category: payload.category || existing.category,
      mediaType: nextMediaType,
      mediaKey: nextMediaKey,
      externalMediaUrl: nextExternalUrl || null,
      eventDate: payload.eventDate || existing.eventDate,
      isPublished: payload.isPublished !== false,
    },
  });

  return serializeHappening(updated);
}

export async function deleteHappening(id) {
  const existing = await prisma.happening.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Happening record not found.', 404);
  }

  if (existing.mediaKey) {
    try {
      await deleteObject(existing.mediaKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Happening Media]', err.message);
    }
  }

  await prisma.happening.delete({ where: { id } });
  return { id };
}
