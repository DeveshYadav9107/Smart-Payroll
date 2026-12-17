import axiosClient from './axiosClient.js';

export const adminApi = {
  async getDashboard() {
    const res = await axiosClient.get('/admin/dashboard');
    return res.data;
  },

  // School Profile
  async getSchoolProfile() {
    const res = await axiosClient.get('/admin/school');
    return res.data;
  },
  async upsertSchoolProfile(payload) {
    const res = await axiosClient.put('/admin/school', payload);
    return res.data;
  },
  async uploadSchoolLogo(file) {
    const formData = new FormData();
    formData.append('logo', file);
    const res = await axiosClient.post('/admin/school/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  // Number Series
  async listNumberSeries() {
    const res = await axiosClient.get('/admin/number-series');
    return res.data;
  },
  async createNumberSeries(payload) {
    const res = await axiosClient.post('/admin/number-series', payload);
    return res.data;
  },
  async updateNumberSeries(id, payload) {
    const res = await axiosClient.put(`/admin/number-series/${id}`, payload);
    return res.data;
  },
  async deleteNumberSeries(id) {
    const res = await axiosClient.delete(`/admin/number-series/${id}`);
    return res.data;
  },

  // Departments
  async listDepartments(params = {}) {
    const res = await axiosClient.get('/admin/departments', { params });
    return res.data;
  },
  async createDepartment(payload) {
    const res = await axiosClient.post('/admin/departments', payload);
    return res.data;
  },
  async updateDepartment(id, payload) {
    const res = await axiosClient.put(`/admin/departments/${id}`, payload);
    return res.data;
  },
  async deleteDepartment(id) {
    const res = await axiosClient.delete(`/admin/departments/${id}`);
    return res.data;
  },

  // Staff Credentials
  async listStaffCredentials(params = {}) {
    const res = await axiosClient.get('/admin/staff-credentials', { params });
    return res.data;
  },
  async resetStaffPassword(id, payload) {
    const res = await axiosClient.patch(`/admin/staff-credentials/${id}/reset-password`, payload);
    return res.data;
  },
  async updateStaffId(id, payload) {
    const res = await axiosClient.patch(`/admin/staff-credentials/${id}/staff-id`, payload);
    return res.data;
  },
  async verifyStaffAccount(id) {
    const res = await axiosClient.patch(`/admin/staff-credentials/${id}/verify`);
    return res.data;
  },
};
