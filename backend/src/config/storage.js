import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ENV_GROUPS } from './env.js';

let s3ClientInstance = null;

function ensureStorageConfigured() {
  const missing = ENV_GROUPS.storage.filter((key) => {
    const val = process.env[key];
    return val === undefined || String(val).trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Cloud storage is not configured. Empty env keys: ${missing.join(', ')}`
    );
  }
}

/**
 * Returns a configured S3-compatible client (AWS S3 / Cloudflare R2).
 */
export function getStorageClient() {
  ensureStorageConfigured();

  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      region: process.env.STORAGE_REGION,
      endpoint: process.env.STORAGE_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.STORAGE_ACCESS_KEY_ID,
        secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY,
      },
    });
  }

  return s3ClientInstance;
}

/**
 * Uploads an in-memory Buffer directly to S3/R2 without touching local disk.
 */
export async function uploadBuffer({ buffer, key, contentType, metadata = {} }) {
  if (!Buffer.isBuffer(buffer)) {
    throw new Error('uploadBuffer requires a valid Buffer instance.');
  }
  if (!key) {
    throw new Error('uploadBuffer requires a target storage key.');
  }

  const client = getStorageClient();
  const bucket = process.env.STORAGE_BUCKET;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: buffer,
    ContentType: contentType || 'application/octet-stream',
    Metadata: metadata,
  });

  await client.send(command);

  return {
    bucket,
    key,
    contentType: contentType || 'application/octet-stream',
  };
}

/**
 * Generates a pre-signed temporary download URL for an object in S3/R2.
 */
export async function getSignedDownloadUrl({ key, expiresInSeconds = 300 }) {
  if (!key) {
    throw new Error('getSignedDownloadUrl requires an object key.');
  }

  const client = getStorageClient();
  const command = new GetObjectCommand({
    Bucket: process.env.STORAGE_BUCKET,
    Key: key,
  });

  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

/**
 * Deletes an object from S3/R2.
 */
export async function deleteObject(key) {
  if (!key) {
    throw new Error('deleteObject requires an object key.');
  }

  const client = getStorageClient();
  const command = new DeleteObjectCommand({
    Bucket: process.env.STORAGE_BUCKET,
    Key: key,
  });

  await client.send(command);
  return { deleted: true, key };
}
