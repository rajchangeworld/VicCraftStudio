import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import { env, useCloudinary } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_ROOT = path.resolve(__dirname, '../../uploads');
export const PUBLIC_DIR = path.join(UPLOAD_ROOT, 'public');
export const PRIVATE_DIR = path.join(UPLOAD_ROOT, 'private');

if (useCloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

await fs.mkdir(PUBLIC_DIR, { recursive: true });
await fs.mkdir(PRIVATE_DIR, { recursive: true });

const EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'application/pdf': '.pdf',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

/** Save a video from a multer temp file path (large uploads are not kept in memory). */
export async function saveVideo(file, { folder = 'videos' } = {}) {
  const meta = { name: file.originalname, mime: file.mimetype, size: file.size };
  try {
    if (useCloudinary) {
      const result = await cloudinary.uploader.upload_large(file.path, {
        folder: `${env.cloudinary.folder}/${folder}`,
        resource_type: 'video',
        chunk_size: 20 * 1024 * 1024,
      });
      return { ...meta, url: result.secure_url, publicId: result.public_id, storage: 'cloudinary', resourceType: 'video' };
    }
    const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${EXT[file.mimetype] || '.mp4'}`;
    await fs.copyFile(file.path, path.join(PUBLIC_DIR, name));
    return { ...meta, url: `/uploads/${name}`, publicId: name, storage: 'local' };
  } finally {
    fs.unlink(file.path).catch(() => {});
  }
}

/**
 * Save an uploaded file (multer memory file).
 * @param {object} file multer file
 * @param {{folder?: string, isPrivate?: boolean}} opts
 * @returns {Promise<{url, publicId, storage, name, mime, size}>}
 */
export async function saveFile(file, { folder = 'projects', isPrivate = false } = {}) {
  const meta = { name: file.originalname, mime: file.mimetype, size: file.size };

  if (useCloudinary) {
    const isImage = file.mimetype.startsWith('image/');
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `${env.cloudinary.folder}/${folder}`,
          resource_type: isImage ? 'image' : 'raw',
          type: isPrivate ? 'authenticated' : 'upload',
          // Images are delivered optimized (auto format + quality) via URL transforms on the frontend
        },
        (err, res) => (err ? reject(err) : resolve(res))
      );
      stream.end(file.buffer);
    });
    return { ...meta, url: result.secure_url, publicId: result.public_id, storage: 'cloudinary' };
  }

  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${EXT[file.mimetype] || ''}`;
  const dir = isPrivate ? PRIVATE_DIR : PUBLIC_DIR;
  await fs.writeFile(path.join(dir, name), file.buffer);
  return {
    ...meta,
    url: isPrivate ? `private:${name}` : `/uploads/${name}`,
    publicId: name,
    storage: 'local',
  };
}

export async function deleteFile({ publicId, storage, url, mime } = {}) {
  try {
    if (!publicId) return;
    if (storage === 'cloudinary' && useCloudinary) {
      const isVideo = String(url || '').includes('/video/') || String(mime || '').startsWith('video/');
      await cloudinary.uploader.destroy(publicId, isVideo ? { resource_type: 'video' } : undefined).catch(() => {});
    } else if (storage === 'local') {
      const dir = String(url || '').startsWith('private:') ? PRIVATE_DIR : PUBLIC_DIR;
      await fs.unlink(path.join(dir, path.basename(publicId))).catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

/** Returns a URL or local path the admin can download a private file from. */
export function privateFileLocation(file) {
  if (file.storage === 'cloudinary') {
    const isImage = (file.mime || '').startsWith('image/');
    return {
      redirect: cloudinary.url(file.publicId, {
        resource_type: isImage ? 'image' : 'raw',
        type: 'authenticated',
        sign_url: true,
        secure: true,
      }),
    };
  }
  return { localPath: path.join(PRIVATE_DIR, path.basename(file.publicId)) };
}
