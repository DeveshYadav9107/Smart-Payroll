import axios from 'axios';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

const resolvedBaseUrl = rawBaseUrl
  ? rawBaseUrl.endsWith('/api/v1')
    ? rawBaseUrl
    : `${rawBaseUrl}/api/v1`
  : undefined;

let inMemoryAccessToken = null;
let refreshPromise = null;
let authHandlers = {
  onTokenRefreshed: null,
  onAuthFailure: null,
};

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

export function clearAccessToken() {
  inMemoryAccessToken = null;
}

export function registerAuthHandlers({ onTokenRefreshed, onAuthFailure }) {
  authHandlers = { onTokenRefreshed, onAuthFailure };
}

export const axiosClient = axios.create({
  baseURL: resolvedBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    if (inMemoryAccessToken) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const AUTH_SKIP_REFRESH_PATHS = [
  '/auth/refresh',
  '/auth/logout',
  '/auth/admin/login',
  '/auth/staff/login',
  '/auth/staff/register',
  '/auth/staff/verify-otp',
  '/auth/student/login',
  '/auth/forgot-password',
  '/auth/reset-password',
];

function shouldSkipRefresh(url = '') {
  return AUTH_SKIP_REFRESH_PATHS.some((path) => url.includes(path));
}

async function performTokenRefresh() {
  if (!refreshPromise) {
    refreshPromise = axiosClient
      .post('/auth/refresh', {})
      .then((res) => {
        const sessionData = res.data?.data;
        if (!sessionData?.accessToken) {
          throw new Error('Missing access token in refresh response');
        }
        setAccessToken(sessionData.accessToken);
        if (typeof authHandlers.onTokenRefreshed === 'function') {
          authHandlers.onTokenRefreshed(sessionData);
        }
        return sessionData;
      })
      .catch((err) => {
        clearAccessToken();
        if (typeof authHandlers.onAuthFailure === 'function') {
          authHandlers.onAuthFailure();
        }
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh(originalRequest.url)
    ) {
      originalRequest._retry = true;
      try {
        const sessionData = await performTokenRefresh();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${sessionData.accessToken}`;
        return axiosClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
