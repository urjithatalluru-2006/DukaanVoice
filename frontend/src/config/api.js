/**
 * Dynamic API URL configuration for DukaanVoice.
 * In production on Netlify: uses VITE_API_URL (e.g. https://your-backend.onrender.com).
 * In local development: falls back to empty string so Vite proxy forwards /api to backend.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const getApiUrl = (endpoint) => {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${cleanEndpoint}`;
};

export default {
  API_BASE_URL,
  getApiUrl
};
