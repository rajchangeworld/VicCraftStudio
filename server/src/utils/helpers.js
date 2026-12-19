import crypto from 'crypto';
import sanitizeHtml from 'sanitize-html';

/** Wrap async route handlers so errors reach the error middleware. */
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Strip all HTML from a string and trim it. */
export function clean(value, max = 5000) {
  if (value === undefined || value === null) return '';
  const str = sanitizeHtml(String(value), { allowedTags: [], allowedAttributes: {} });
  return str.trim().slice(0, max);
}

/** Recursively clean every string in an object/array. */
export function cleanDeep(input, max = 10000) {
  if (Array.isArray(input)) return input.map((v) => cleanDeep(v, max));
  if (input && typeof input === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(input)) out[k] = cleanDeep(v, max);
    return out;
  }
  if (typeof input === 'string') return clean(input, max);
  return input;
}

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function uniqueSlug(Model, base, excludeId) {
  const root = slugify(base) || 'item';
  let slug = root;
  let i = 2;
  // eslint-disable-next-line no-await-in-loop
  while (await Model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    slug = `${root}-${i++}`;
  }
  return slug;
}

/** Human-friendly unique id, e.g. INQ-20261219-7F3K2 */
export function makeRef(prefix) {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(5);
  let rand = '';
  for (const b of bytes) rand += alphabet[b % alphabet.length];
  return `${prefix}-${date}-${rand}`;
}

export const randomToken = () => crypto.randomBytes(24).toString('hex');

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || ''));
export const isPhone = (v) => !v || /^[+\d][\d\s\-()]{6,20}$/.test(String(v));

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
