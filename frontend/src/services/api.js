import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://nexus-trace.onrender.com';
let csrfToken = null;
let accessToken = null;

export function setAuthTokens({ csrf, access }) {
  csrfToken = csrf || null;
  accessToken = access || null;
  if (csrf) sessionStorage.setItem('nexus_csrf', csrf);
  else sessionStorage.removeItem('nexus_csrf');
  if (access) sessionStorage.setItem('nexus_access', access);
  else sessionStorage.removeItem('nexus_access');
}

export function restoreAuthTokens() {
  csrfToken = sessionStorage.getItem('nexus_csrf') || null;
  accessToken = sessionStorage.getItem('nexus_access') || null;
}

restoreAuthTokens();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  const method = (config.method || 'get').toUpperCase();
  if (csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.includes('/api/auth/login') && !url.includes('/api/auth/me')) {
      window.dispatchEvent(new CustomEvent('nexus:unauthorized'));
    }
    const message =
      error.response?.data?.error?.message ||
      error.response?.data?.detail ||
      error.message ||
      'Unable to reach backend API.';
    const wrapped = new Error(message);
    wrapped.status = status;
    wrapped.code = error.response?.data?.error?.code || 'NETWORK_ERROR';
    wrapped.isNetworkError = !error.response;
    return Promise.reject(wrapped);
  }
);

export async function downloadAuthenticatedFile(url, filename) {
  const response = await api.get(url, { responseType: 'blob' });
  const blobUrl = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export default api;
