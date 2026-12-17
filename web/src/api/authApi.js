import axiosClient from './axiosClient.js';

export const authApi = {
  async adminLogin(payload) {
    const res = await axiosClient.post('/auth/admin/login', payload);
    return res.data;
  },
  async staffRegister(payload) {
    const res = await axiosClient.post('/auth/staff/register', payload);
    return res.data;
  },
  async staffVerifyOtp(payload) {
    const res = await axiosClient.post('/auth/staff/verify-otp', payload);
    return res.data;
  },
  async staffLogin(payload) {
    const res = await axiosClient.post('/auth/staff/login', payload);
    return res.data;
  },
  async studentLogin(payload) {
    const res = await axiosClient.post('/auth/student/login', payload);
    return res.data;
  },
  async forgotPassword(payload) {
    const res = await axiosClient.post('/auth/forgot-password', payload);
    return res.data;
  },
  async resetPassword(payload) {
    const res = await axiosClient.post('/auth/reset-password', payload);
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
  async changePassword(payload) {
    const res = await axiosClient.post('/auth/change-password', payload);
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
