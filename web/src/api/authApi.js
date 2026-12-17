import axiosClient from './axiosClient.js';

export const authApi = {
  async login({ identifier, password }) {
    const res = await axiosClient.post('/auth/login', { identifier, password });
    return res.data;
  },
  async refreshSession() {
    const res = await axiosClient.post('/auth/refresh', {});
    return res.data;
  },
  async logout() {
    const res = await axiosClient.post('/auth/logout', {});
    return res.data;
  },
  async getMe() {
    const res = await axiosClient.get('/auth/me');
    return res.data;
  },
  async changePassword({ oldPassword, newPassword, confirmPassword }) {
    const res = await axiosClient.post('/auth/change-password', {
      oldPassword,
      newPassword,
      confirmPassword,
    });
    return res.data;
  },
};

export function extractApiError(error, fallbackMessage = 'Request failed') {
  const data = error?.response?.data;
  if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(' • ');
  }
  return data?.message || error?.message || fallbackMessage;
}
