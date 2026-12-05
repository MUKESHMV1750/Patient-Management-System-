import axios from 'axios';

function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || '').trim();
  if (!raw) {
    return import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';
  }
  const clean = raw.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

const baseURL = resolveApiBaseUrl();
const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pms_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r.data,
  (err) => {
    if (err.response?.status === 405) {
      return Promise.reject(
        new Error(
          'Server returned 405 (Method Not Allowed). Ensure your Vercel project deploys the backend API (Root Directory = "."), or set VITE_API_URL to your deployed backend URL.'
        )
      );
    }
    return Promise.reject(new Error(err.response?.data?.message || err.message || 'Network error'));
  }
);

export default api;
