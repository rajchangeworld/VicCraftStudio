import { fileUrl } from '../api/client';

/**
 * Optimised image URL. Unsplash and Cloudinary URLs are resized on the fly;
 * other URLs are returned unchanged.
 */
export function img(url, width = 1600) {
  if (!url) return '';
  const u = fileUrl(url);
  if (u.includes('images.unsplash.com')) {
    return u.replace(/([?&])w=\d+/, `$1w=${width}`);
  }
  if (u.includes('res.cloudinary.com') && u.includes('/upload/') && !u.includes('/upload/f_auto')) {
    return u.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  return u;
}

export function srcSet(url, widths = [640, 960, 1400, 2000]) {
  if (!url) return undefined;
  if (!url.includes('images.unsplash.com') && !url.includes('res.cloudinary.com')) return undefined;
  return widths.map((w) => `${img(url, w)} ${w}w`).join(', ');
}

export function waLink(number, message) {
  const n = String(number || '').replace(/[^\d]/g, '');
  if (!n) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(message || '')}`;
}

export function money(n, currency = 'INR') {
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n || 0);
  } catch {
    return `${currency} ${Math.round(n || 0)}`;
  }
}

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const cx = (...c) => c.filter(Boolean).join(' ');

export const STATUSES = ['Pending', 'Under Review', 'Quotation Sent', 'Accepted', 'Rejected', 'Completed'];

export const PROJECT_TYPES = ['New Interior', 'Renovation / Makeover', 'Single Room', 'Turnkey Project', 'Commercial Fit-out', 'Design Consultation', 'Other'];
export const PROPERTY_TYPES = ['Apartment', 'Villa', 'Independent House', 'Penthouse', 'Office', 'Retail / Showroom', 'Restaurant / Café', 'Hotel / Hospitality', 'Other'];
export const DESIGN_STYLES = ['Modern', 'Contemporary', 'Minimal', 'Luxury Classic', 'Japandi', 'Scandinavian', 'Industrial', 'Indian Contemporary', 'Not sure yet'];
export const SERVICE_OPTIONS = [
  'Complete Interior Design',
  'Living Room Design',
  'Bedroom Design',
  'Kitchen Design',
  'Office Interior',
  'Commercial Interior',
  '3D Visualization',
  'Floor Plans',
  'Other',
];
export const TIMELINES = ['Immediately', 'Within 1 Month', 'Within 3 Months', 'Flexible'];

export const PROJECT_FILTERS = [
  ['', 'All Projects'],
  ['living-room', 'Living Room'],
  ['bedroom', 'Bedroom'],
  ['kitchen', 'Kitchen'],
  ['residential', 'Residential'],
  ['commercial', 'Commercial'],
  ['office', 'Office'],
  ['exterior', 'Exterior'],
  ['3d-visualization', '3D Visualization'],
];

export const VIDEO_CATEGORIES = [
  'Interior Walkthroughs',
  '3D Interior Visualizations',
  'Luxury Home Tours',
  'Design Transformations',
  'Project Showcases',
];

/** Extract a YouTube id from any common URL form. */
export function youtubeId(url = '') {
  const m = String(url).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  return m ? m[1] : null;
}
export const ytThumb = (url) => (youtubeId(url) ? `https://i.ytimg.com/vi/${youtubeId(url)}/hqdefault.jpg` : '');

/** Fallback interior photos used when an image URL fails to load. */
export const FALLBACKS = [
  'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1600&q=80',
];
