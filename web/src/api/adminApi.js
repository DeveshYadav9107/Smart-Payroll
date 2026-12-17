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

  // Admin Attendance & Corrections
  async listAttendance(params = {}) {
    const res = await axiosClient.get('/admin/attendance', { params });
    return res.data;
  },
  async markAttendance(payload) {
    const res = await axiosClient.post('/admin/attendance/mark', payload);
    return res.data;
  },
  async listAttendanceCorrections(params = {}) {
    const res = await axiosClient.get('/admin/attendance/corrections', { params });
    return res.data;
  },
  async reviewAttendanceCorrection(id, payload) {
    const res = await axiosClient.patch(`/admin/attendance/corrections/${id}/review`, payload);
    return res.data;
  },
  async runAttendanceScheduler(date = null) {
    const res = await axiosClient.post('/admin/attendance/run-scheduler', date ? { date } : {});
    return res.data;
  },

  // Admin Staff Leave Approvals
  async listLeaves(params = {}) {
    const res = await axiosClient.get('/admin/leaves', { params });
    return res.data;
  },
  async reviewLeave(id, payload) {
    const res = await axiosClient.patch(`/admin/leaves/${id}/review`, payload);
    return res.data;
  },

  // Admin Reports
  async getAttendanceReport(params = {}) {
    const res = await axiosClient.get('/admin/reports/attendance', { params });
    return res.data;
  },
  async getPayrollReport(params = {}) {
    const res = await axiosClient.get('/admin/reports/payroll', { params });
    return res.data;
  },
  async getLeavesReport(params = {}) {
    const res = await axiosClient.get('/admin/reports/leaves', { params });
    return res.data;
  },

  // Admin Support Tickets
  async listSupportTickets(params = {}) {
    const res = await axiosClient.get('/admin/support-tickets', { params });
    return res.data;
  },
  async updateSupportTicket(id, payload) {
    const res = await axiosClient.patch(`/admin/support-tickets/${id}`, payload);
    return res.data;
  },

  // CSV Downloads (in-memory stream -> Blob)
  async downloadCsv(endpoint, params = {}) {
    const res = await axiosClient.get(`/admin/downloads/${endpoint}`, {
      params,
      responseType: 'blob',
    });
    return res;
  },
};
