import axios from 'axios';

const TOKEN_KEY = 'paris_holidays_admin_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const fieldErrors = error.response?.data?.errors;
    const detailedMessage =
      Array.isArray(fieldErrors) && fieldErrors.length > 0
        ? fieldErrors.map((e) => e.message).join(' • ')
        : null;
    const message =
      detailedMessage ||
      error.response?.data?.message ||
      error.message ||
      'Unable to reach server. Please check your connection and try again.';
    const enhanced = new Error(message);
    enhanced.status = error.response?.status;
    enhanced.code = error.response?.data?.code;
    enhanced.errors = fieldErrors;
    enhanced.details = error.response?.data?.details;
    return Promise.reject(enhanced);
  }
);

export function saveAdminToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearAdminToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getAdminToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export default api;
