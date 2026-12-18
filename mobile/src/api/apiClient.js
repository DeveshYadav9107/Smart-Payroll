import axios from 'axios';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from '../utils/tokenStorage';

const rawEnvBaseUrl = (process.env.EXPO_PUBLIC_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

export function getApiBaseUrl() {
  if (!rawEnvBaseUrl) return '';
  return rawEnvBaseUrl.endsWith('/api/v1')
    ? rawEnvBaseUrl
    : `${rawEnvBaseUrl}/api/v1`;
}

export function isApiConfigured() {
  return Boolean(getApiBaseUrl());
}

let inMemoryAccessToken = null;
let refreshPromise = null;
let authHandlers = {
  onTokenRefreshed: null,
  onAuthFailure: null,
};

export function setMemoryAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export function clearMemoryAccessToken() {
  inMemoryAccessToken = null;
}

export function registerAuthHandlers({ onTokenRefreshed, onAuthFailure }) {
  authHandlers = { onTokenRefreshed, onAuthFailure };
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl() || undefined,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
    'x-client-type': 'mobile',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    const baseUrl = getApiBaseUrl();
    if (!baseUrl) {
      return Promise.reject(
        new Error(
          'EXPO_PUBLIC_API_BASE_URL is empty in mobile/.env. Set your backend URL and restart Expo.'
        )
      );
    }
    config.baseURL = baseUrl;
    config.headers = config.headers || {};
    config.headers['x-client-type'] = 'mobile';

    if (!inMemoryAccessToken) {
      inMemoryAccessToken = await getAccessToken();
    }
    if (inMemoryAccessToken) {
      config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const AUTH_SKIP_REFRESH_PATHS = ['/auth/login', '/auth/refresh', '/auth/logout'];

function shouldSkipRefresh(url = '') {
  return AUTH_SKIP_REFRESH_PATHS.some((path) => String(url).includes(path));
}

export async function performTokenRefresh() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const baseUrl = getApiBaseUrl();
      const storedRefreshToken = await getRefreshToken();

      if (!baseUrl || !storedRefreshToken) {
        throw new Error('No active session token available.');
      }

      const res = await axios.post(
        `${baseUrl}/auth/refresh`,
        { refreshToken: storedRefreshToken },
        {
          timeout: 15000,
          headers: {
            'Content-Type': 'application/json',
            'x-client-type': 'mobile',
          },
        }
      );

      const sessionData = res.data?.data;
      if (!sessionData?.accessToken || !sessionData?.refreshToken) {
        throw new Error('Invalid token rotation payload returned by server.');
      }

      setMemoryAccessToken(sessionData.accessToken);
      await saveTokens({
        accessToken: sessionData.accessToken,
        refreshToken: sessionData.refreshToken,
      });

      if (typeof authHandlers.onTokenRefreshed === 'function') {
        authHandlers.onTokenRefreshed(sessionData);
      }

      return sessionData;
    })()
      .catch(async (err) => {
        clearMemoryAccessToken();
        await clearTokens();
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

apiClient.interceptors.response.use(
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
        originalRequest.headers['x-client-type'] = 'mobile';
        originalRequest.headers.Authorization = `Bearer ${sessionData.accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
