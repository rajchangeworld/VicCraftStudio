import axios from 'axios';

// In dev Vite proxies /api to the Express server. In production set VITE_API_URL if the API lives elsewhere.
export const API_BASE = import.meta.env.VITE_API_URL || '';

export const api = axios.create({
  baseURL: `${API_BASE}/api`,
  withCredentials: true,
  timeout: 60000,
});

/** True only in the static GitHub Pages preview (npm run build:pages), which has no server. */
export const IS_PREVIEW = import.meta.env.MODE === 'pages';
if (IS_PREVIEW) api.defaults.adapter = (config) => import('./preview').then((m) => m.previewAdapter(config));

/** Turn any axios error into a readable message (+ field errors if the API sent them). */
export function errMsg(err) {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ECONNABORTED') return 'The request took too long. Check your connection and try again.';
  if (err?.message === 'Network Error') return 'Cannot reach the server. Check your connection and try again.';
  return 'Something went wrong. Please try again.';
}
export const fieldErrors = (err) => err?.response?.data?.details || {};

/** Absolute URL for files served by the API (local storage mode). */
export const fileUrl = (url) => (url && url.startsWith('/uploads') ? `${API_BASE}${url}` : url);
