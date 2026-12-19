import jwt from 'jsonwebtoken';
import multer from 'multer';
import os from 'os';
import fs from 'fs';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { Admin } from '../models/index.js';
import { HttpError } from '../utils/helpers.js';

export const AUTH_COOKIE = 'as_admin';

/* ---------- Auth ---------- */
export async function requireAdmin(req, res, next) {
  try {
    const bearer = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : null;
    const token = req.cookies?.[AUTH_COOKIE] || bearer;
    if (!token) throw new HttpError(401, 'Please sign in to continue.');
    const payload = jwt.verify(token, env.jwtSecret);
    const admin = await Admin.findById(payload.sub);
    if (!admin) throw new HttpError(401, 'Session expired. Please sign in again.');
    req.admin = admin;
    next();
  } catch (err) {
    next(err instanceof HttpError ? err : new HttpError(401, 'Session expired. Please sign in again.'));
  }
}

/* ---------- Uploads ---------- */
const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const DOC_MIME = [...IMAGE_MIME, 'application/pdf'];

function makeUploader(allowed, maxFiles) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: env.maxFileMb * 1024 * 1024, files: maxFiles },
    fileFilter: (req, file, cb) => {
      if (allowed.includes(file.mimetype)) return cb(null, true);
      cb(new HttpError(400, `"${file.originalname}" is not allowed. Use JPG, PNG, WEBP${allowed.includes('application/pdf') ? ' or PDF' : ''}.`));
    },
  });
}
export const imageUpload = makeUploader(IMAGE_MIME, 30);

/* Videos are streamed to a temp file (not memory) because they are large. */
const VIDEO_MIME = ['video/mp4', 'video/webm', 'video/quicktime'];
export const videoUpload = multer({
  storage: multer.diskStorage({ destination: os.tmpdir() }),
  limits: { fileSize: env.maxVideoMb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (VIDEO_MIME.includes(file.mimetype)) return cb(null, true);
    cb(new HttpError(400, `"${file.originalname}" is not allowed. Upload an MP4, WEBM or MOV video.`));
  },
});

export function verifyVideoSignature(req, res, next) {
  const f = req.file;
  if (!f) return next(new HttpError(400, 'Choose a video file.'));
  try {
    const fd = fs.openSync(f.path, 'r');
    const b = Buffer.alloc(12);
    fs.readSync(fd, b, 0, 12, 0);
    fs.closeSync(fd);
    const ok = b.subarray(4, 8).toString() === 'ftyp' || b.subarray(0, 4).toString('hex') === '1a45dfa3';
    if (!ok) {
      fs.unlink(f.path, () => {});
      return next(new HttpError(400, `"${f.originalname}" is not a valid video file.`));
    }
    next();
  } catch (e) {
    next(e);
  }
}
export const inquiryUpload = makeUploader(DOC_MIME, 10);

/** Quick magic-number check so a renamed .exe can't pass as an image/pdf. */
export function verifyFileSignatures(req, res, next) {
  const files = req.files || (req.file ? [req.file] : []);
  for (const f of files) {
    const b = f.buffer;
    const hex = b.subarray(0, 12).toString('hex');
    const ok =
      (f.mimetype === 'image/jpeg' && hex.startsWith('ffd8ff')) ||
      (f.mimetype === 'image/png' && hex.startsWith('89504e47')) ||
      (f.mimetype === 'image/webp' && hex.startsWith('52494646') && b.subarray(8, 12).toString() === 'WEBP') ||
      (f.mimetype === 'image/avif' && b.subarray(4, 12).toString().startsWith('ftyp')) ||
      (f.mimetype === 'application/pdf' && b.subarray(0, 4).toString() === '%PDF');
    if (!ok) return next(new HttpError(400, `"${f.originalname}" looks damaged or is not a real ${f.mimetype} file.`));
  }
  next();
}

/* ---------- Spam protection ---------- */
export const publicFormLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many submissions from this network. Please try again in a few minutes.' },
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Try again in 15 minutes.' },
});

/**
 * Honeypot + timing check. Forms send `company_website` (hidden, must be empty)
 * and `startedAt` (ms timestamp when the form was opened).
 */
export function antiSpam(req, res, next) {
  const body = req.body || {};
  if (body.company_website) return res.status(200).json({ ok: true }); // silently drop bots
  const startedAt = Number(body.startedAt);
  if (startedAt && Date.now() - startedAt < 3000) {
    return next(new HttpError(400, 'Form submitted too quickly. Please review and submit again.'));
  }
  next();
}

/* ---------- Errors ---------- */
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong.';

  if (err instanceof multer.MulterError) {
    status = 400;
    if (err.code === 'LIMIT_FILE_SIZE') message = `Each file must be under ${env.maxFileMb} MB.`;
    else if (err.code === 'LIMIT_FILE_COUNT') message = 'Too many files in one upload.';
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(' ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid id.';
  } else if (err.code === 11000) {
    status = 409;
    message = `That ${Object.keys(err.keyValue || {}).join(', ') || 'value'} already exists.`;
  }

  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 && env.isProd ? 'Server error. Please try again.' : message,
    ...(err.details ? { details: err.details } : {}),
  });
}
