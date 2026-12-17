import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import {
  deleteObject,
  getSignedDownloadUrl,
  uploadBuffer,
} from '../../config/storage.js';
import { AppError } from '../../middlewares/error.middleware.js';

const MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

const LOGO_URL_EXPIRY_SECONDS = 300;

async function attachSignedLogoUrl(profile) {
  if (!profile) return null;

  let logoUrl = null;
  if (profile.logoKey) {
    try {
      logoUrl = await getSignedDownloadUrl({
        key: profile.logoKey,
        expiresInSeconds: LOGO_URL_EXPIRY_SECONDS,
      });
    } catch (err) {
      console.warn('[Storage Warning - School Logo URL]', err.message);
    }
  }

  return {
    ...profile,
    logoUrl,
  };
}

export async function getSchoolProfile() {
  const profile = await prisma.schoolProfile.findFirst({
    orderBy: { createdAt: 'asc' },
  });
  return attachSignedLogoUrl(profile);
}

export async function upsertSchoolProfile(data) {
  const existing = await prisma.schoolProfile.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  const saved = existing
    ? await prisma.schoolProfile.update({
        where: { id: existing.id },
        data,
      })
    : await prisma.schoolProfile.create({
        data,
      });

  return attachSignedLogoUrl(saved);
}

export async function uploadSchoolLogo(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new AppError('Logo image file is required.', 400);
  }

  const ext = MIME_TO_EXT[file.mimetype];
  if (!ext) {
    throw new AppError('Unsupported image format. Allowed: PNG, JPEG, WEBP.', 400);
  }

  const existing = await prisma.schoolProfile.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  if (!existing) {
    throw new AppError(
      'Please save School Profile basic details before uploading a school logo.',
      400
    );
  }

  const newKey = `school/logos/${crypto.randomUUID()}.${ext}`;
  const oldKey = existing.logoKey;

  await uploadBuffer({
    buffer: file.buffer,
    key: newKey,
    contentType: file.mimetype,
    metadata: {
      module: 'school-profile',
    },
  });

  const updated = await prisma.schoolProfile.update({
    where: { id: existing.id },
    data: { logoKey: newKey },
  });

  if (oldKey && oldKey !== newKey) {
    try {
      await deleteObject(oldKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Old Logo]', err.message);
    }
  }

  return attachSignedLogoUrl(updated);
}
