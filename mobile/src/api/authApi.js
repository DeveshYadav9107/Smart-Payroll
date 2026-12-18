import apiClient from './apiClient';

export const authApi = {
  async login({ identifier, password }) {
    const res = await apiClient.post('/auth/login', { identifier, password });
    return res.data;
  },
  async refreshSession(refreshToken) {
    const res = await apiClient.post('/auth/refresh', { refreshToken });
    return res.data;
  },
  async logout(refreshToken) {
    const res = await apiClient.post('/auth/logout', refreshToken ? { refreshToken } : {});
    return res.data;
  },
  async getMe() {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },
  async changePassword({ oldPassword, newPassword, confirmPassword }) {
    const res = await apiClient.post('/auth/change-password', {
      oldPassword,
      newPassword,
      confirmPassword,
    });
    return res.data;
  },
  async registerDeviceToken({ fcmToken, platform }) {
    const res = await apiClient.post('/auth/device-token', { fcmToken, platform });
    return res.data;
  },
  async removeDeviceToken(fcmToken) {
    const res = await apiClient.delete('/auth/device-token', {
      data: { fcmToken },
    });
    return res.data;
  },
  async getAppConfig() {
    const res = await apiClient.get('/system/app-config');
    return res.data;
  },
  async listHolidays(params = {}) {
    const res = await apiClient.get('/holidays', { params });
    return res.data;
  },
};

export function extractApiError(error, fallbackMessage = 'Request failed') {
  const data = error?.response?.data;
  if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(' • ');
  }
  if (data?.message) {
    return data.message;
  }
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') {
    return 'Unable to reach the school server. Check Wi-Fi, Firewall, and EXPO_PUBLIC_API_BASE_URL in mobile/.env.';
  }
  return error?.message || fallbackMessage;
}
