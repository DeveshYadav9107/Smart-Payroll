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

async function serializeHappening(item, viewerStaffId = null) {
  const mediaUrl = await signOptionalObjectUrl(item.mediaKey, 300);
  return {
    ...item,
    mediaUrl,
    postedByRole: item.postedByRole || 'ADMIN',
    postedByName: item.postedByName || 'School Administration',
    ...(viewerStaffId ? { isOwner: item.postedByStaffId === viewerStaffId } : {}),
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

async function createHappeningRecord(authorMeta, payload, file, viewerStaffId = null) {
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
      createdByAdminId: authorMeta.createdByAdminId ?? null,
      postedByRole: authorMeta.postedByRole,
      postedByStaffId: authorMeta.postedByStaffId ?? null,
      postedByName: authorMeta.postedByName || null,
    },
  });

  return serializeHappening(created, viewerStaffId);
}

async function updateHappeningRecord(existing, payload, file, viewerStaffId = null) {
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
    where: { id: existing.id },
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

  return serializeHappening(updated, viewerStaffId);
}

async function deleteHappeningRecord(existing) {
  if (existing.mediaKey) {
    try {
      await deleteObject(existing.mediaKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Happening Media]', err.message);
    }
  }
  await prisma.happening.delete({ where: { id: existing.id } });
  return { id: existing.id };
}

// ============================================================================
// ADMIN & PUBLIC HAPPENINGS
// ============================================================================

export async function listAdminHappenings() {
  const rows = await prisma.happening.findMany({
    orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
  });
  return Promise.all(rows.map((row) => serializeHappening(row)));
}

export async function listPublishedHappenings() {
  const rows = await prisma.happening.findMany({
    where: { isPublished: true },
    orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
  });
  return Promise.all(rows.map((row) => serializeHappening(row)));
}

export async function createHappening(adminId, payload, file) {
  const admin = adminId
    ? await prisma.admin.findUnique({ where: { id: adminId }, select: { name: true } })
    : null;
  return createHappeningRecord(
    {
      createdByAdminId: adminId,
      postedByRole: 'ADMIN',
      postedByStaffId: null,
      postedByName: admin?.name || 'School Administration',
    },
    payload,
    file
  );
}

export async function updateHappening(id, payload, file) {
  const existing = await prisma.happening.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Happening record not found.', 404);
  }
  return updateHappeningRecord(existing, payload, file);
}

export async function deleteHappening(id) {
  const existing = await prisma.happening.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Happening record not found.', 404);
  }
  return deleteHappeningRecord(existing);
}

// ============================================================================
// STAFF (TEACHER) HAPPENINGS — VIEW ALL + STRICT OWNER-ONLY EDIT/DELETE
// ============================================================================

export async function listStaffHappenings(staffId) {
  const rows = await prisma.happening.findMany({
    where: {
      OR: [{ isPublished: true }, { postedByStaffId: staffId }],
    },
    orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
  });
  return Promise.all(rows.map((row) => serializeHappening(row, staffId)));
}

export async function createStaffHappening(staffId, payload, file) {
  const emp = await prisma.employee.findUnique({
    where: { id: staffId },
    select: { firstName: true, lastName: true },
  });
  if (!emp) {
    throw new AppError('Staff profile not found.', 404);
  }

  return createHappeningRecord(
    {
      createdByAdminId: null,
      postedByRole: 'STAFF',
      postedByStaffId: staffId,
      postedByName: `${emp.firstName} ${emp.lastName}`.trim(),
    },
    { ...payload, isPublished: true },
    file,
    staffId
  );
}

export async function updateStaffHappening(staffId, id, payload, file) {
  const existing = await prisma.happening.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Happening record not found.', 404);
  }
  if (existing.postedByStaffId !== staffId) {
    throw new AppError(
      'Access denied. You can only edit happenings that you uploaded.',
      403
    );
  }
  return updateHappeningRecord(existing, { ...payload, isPublished: true }, file, staffId);
}

export async function deleteStaffHappening(staffId, id) {
  const existing = await prisma.happening.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Happening record not found.', 404);
  }
  if (existing.postedByStaffId !== staffId) {
    throw new AppError(
      'Access denied. You can only delete happenings that you uploaded.',
      403
    );
  }
  return deleteHappeningRecord(existing);
}
