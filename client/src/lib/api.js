import axios from 'axios';
import { clientEnv } from '../config/env';

// In-memory access token store (never localStorage)
let accessToken = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function getApiErrorMessage(err, fallback) {
  const detailsMsg = err?.response?.data?.error?.details?.[0]?.message;
  if (detailsMsg) return detailsMsg;

  const apiMsg = err?.response?.data?.error?.message || err?.response?.data?.message;
  if (apiMsg) return apiMsg;

  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out. The server or email service took too long to respond.';
  }

  if (!err?.response) {
    const isRemoteHost =
      typeof window !== 'undefined' &&
      !['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (isRemoteHost && /localhost|127\.0\.0\.1/.test(clientEnv.VITE_API_URL)) {
      return 'VITE_API_URL is not configured for production (still pointing to localhost).';
    }
    return 'Cannot reach the server. Check VITE_API_URL, CORS (CLIENT_URL), and server status.';
  }

  if (err.response.status >= 500) {
    return `Server error (${err.response.status}). Check your Vercel server logs and environment variables.`;
  }

  return fallback;
}

export const api = axios.create({
  baseURL: clientEnv.VITE_API_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const isAuthRefresh = originalRequest?.url?.includes('/auth/refresh');

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthRefresh) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = api
            .post('/auth/refresh')
            .then((res) => {
              const newToken = res.data?.data?.accessToken || null;
              setAccessToken(newToken);
              return newToken;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const newToken = await refreshPromise;
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      } catch {
        setAccessToken(null);
      }
    }

    return Promise.reject(error);
  }
);
