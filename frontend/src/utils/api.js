// Central axios API client for the Billify backend (FastAPI + MySQL).
import axios from 'axios';

// Use a relative path so requests go through the Vite dev proxy (see vite.config.js),
// which forwards /api to the backend. This avoids hardcoding the backend host/port.
const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT access token (if present) to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('billify_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401, clear the session and bounce to the login screen.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('billify_token');
      // Avoid redirect loops if we are already on the login page.
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Normalise FastAPI error payloads into a plain message string.
export const getErrorMessage = (error, fallback = 'Something went wrong') => {
  const detail = error?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail[0]?.msg || fallback;
  }
  return error?.message || fallback;
};

export default api;
