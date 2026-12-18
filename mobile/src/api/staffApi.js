import apiClient from './apiClient';

export const staffApi = {
  async getDashboard() {
    const res = await apiClient.get('/staff/dashboard');
    return res.data;
  },
  async getProfile() {
    const res = await apiClient.get('/staff/profile');
    return res.data;
  },
  async updateProfile(payload) {
    const res = await apiClient.put('/staff/profile', payload);
    return res.data;
  },
  async uploadPhoto(fileAsset) {
    const formData = new FormData();
    formData.append('photo', {
      uri: fileAsset.uri,
      name: fileAsset.name || 'staff-photo.jpg',
      type: fileAsset.mimeType || fileAsset.type || 'image/jpeg',
    });

    const res = await apiClient.post('/staff/profile/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (data) => data,
    });
    return res.data;
  },

  // Attendance & Corrections
  async getTodayAttendance() {
    const res = await apiClient.get('/staff/attendance/today');
    return res.data;
  },
  async punchIn(payload = {}) {
    const res = await apiClient.post('/staff/attendance/punch-in', payload);
    return res.data;
  },
  async punchOut(payload = {}) {
    const res = await apiClient.post('/staff/attendance/punch-out', payload);
    return res.data;
  },
  async getAttendanceHistory(params = {}) {
    const res = await apiClient.get('/staff/attendance/history', { params });
    return res.data;
  },
  async listCorrections() {
    const res = await apiClient.get('/staff/attendance/corrections');
    return res.data;
  },
  async submitCorrection(payload) {
    const res = await apiClient.post('/staff/attendance/corrections', payload);
    return res.data;
  },

  // Leave Management
  async listLeaves() {
    const res = await apiClient.get('/staff/leaves');
    return res.data;
  },
  async applyLeave(payload) {
    const res = await apiClient.post('/staff/leaves', payload);
    return res.data;
  },
  async cancelLeave(id) {
    const res = await apiClient.delete(`/staff/leaves/${id}`);
    return res.data;
  },

  // Salary & Payslips
  async listPayslips(params = {}) {
    const res = await apiClient.get('/staff/payroll/payslips', { params });
    return res.data;
  },
  async getPayslipReceipt(id) {
    const res = await apiClient.get(`/staff/payroll/payslips/${id}/receipt`);
    return res.data;
  },

  // Documents Vault
  async listDocuments() {
    const res = await apiClient.get('/staff/documents');
    return res.data;
  },
  async uploadDocument({ title, documentType, file }) {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('documentType', documentType);
    formData.append('file', {
      uri: file.uri,
      name: file.name || 'document.pdf',
      type: file.mimeType || file.type || 'application/pdf',
    });

    const res = await apiClient.post('/staff/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (data) => data,
    });
    return res.data;
  },
  async getDocumentDownloadUrl(id) {
    const res = await apiClient.get(`/staff/documents/${id}/download-url`);
    return res.data;
  },
  async deleteDocument(id) {
    const res = await apiClient.delete(`/staff/documents/${id}`);
    return res.data;
  },

  // Help & Support
  async listSupportTickets() {
    const res = await apiClient.get('/staff/support-tickets');
    return res.data;
  },
  async createSupportTicket(payload) {
    const res = await apiClient.post('/staff/support-tickets', payload);
    return res.data;
  },

  // Student Marks Entry (Strictly Assigned-Only)
  async listMyMarkAssignments() {
    const res = await apiClient.get('/staff/marks/my-assignments');
    return res.data;
  },
  async listMarkClasses() {
    const res = await apiClient.get('/staff/marks/classes');
    return res.data;
  },
  async listMarkStudents(params = {}) {
    const res = await apiClient.get('/staff/marks/students', { params });
    return res.data;
  },
  async listMarkSubjects(params = {}) {
    const res = await apiClient.get('/staff/marks/subjects', { params });
    return res.data;
  },
  async createMarkSubject(payload) {
    const res = await apiClient.post('/staff/marks/subjects', payload);
    return res.data;
  },
  async getMarkEntries(examScheduleId) {
    const res = await apiClient.get('/staff/marks/entries', {
      params: { examScheduleId },
    });
    return res.data;
  },
  async bulkSaveMarks(payload) {
    const res = await apiClient.post('/staff/marks/entries/bulk', payload);
    return res.data;
  },

  // Scoped Class/Subject Announcements
  async listAnnouncements() {
    const res = await apiClient.get('/staff/announcements');
    return res.data;
  },
  async createAnnouncement(payload) {
    const res = await apiClient.post('/staff/announcements', payload);
    return res.data;
  },
  async deleteAnnouncement(id) {
    const res = await apiClient.delete(`/staff/announcements/${id}`);
    return res.data;
  },
};
