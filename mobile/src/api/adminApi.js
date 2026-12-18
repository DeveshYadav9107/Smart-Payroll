import apiClient from './apiClient';

export const adminApi = {
  async getDashboard() {
    const res = await apiClient.get('/admin/dashboard');
    return res.data;
  },

  // Staff Attendance & Corrections
  async listAttendance(params = {}) {
    const res = await apiClient.get('/admin/attendance', { params });
    return res.data;
  },
  async listAttendanceCorrections(params = {}) {
    const res = await apiClient.get('/admin/attendance/corrections', { params });
    return res.data;
  },
  async reviewAttendanceCorrection(id, payload) {
    const res = await apiClient.patch(`/admin/attendance/corrections/${id}/review`, payload);
    return res.data;
  },

  // Staff Leave Approvals
  async listLeaves(params = {}) {
    const res = await apiClient.get('/admin/leaves', { params });
    return res.data;
  },
  async reviewLeave(id, payload) {
    const res = await apiClient.patch(`/admin/leaves/${id}/review`, payload);
    return res.data;
  },

  // Student Leave Approvals
  async listStudentLeaves(params = {}) {
    const res = await apiClient.get('/admin/student-leaves', { params });
    return res.data;
  },
  async reviewStudentLeave(id, payload) {
    const res = await apiClient.patch(`/admin/student-leaves/${id}/review`, payload);
    return res.data;
  },

  // Fee Payment Verification
  async listFeePayments(params = {}) {
    const res = await apiClient.get('/admin/fees/payments', { params });
    return res.data;
  },
  async verifyFeePayment(id, status) {
    const res = await apiClient.patch(`/admin/fees/payments/${id}/verify`, { status });
    return res.data;
  },

  // Announcements Broadcast
  async listNotifications() {
    const res = await apiClient.get('/admin/notifications');
    return res.data;
  },
  async createNotification(payload) {
    const res = await apiClient.post('/admin/notifications', payload);
    return res.data;
  },
  async deleteNotification(id) {
    const res = await apiClient.delete(`/admin/notifications/${id}`);
    return res.data;
  },

  // Campus Happenings
  async listHappenings() {
    const res = await apiClient.get('/admin/happenings');
    return res.data;
  },
  async createHappening({
    title,
    description,
    category,
    eventDate,
    externalMediaUrl,
    isPublished,
    file,
  }) {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('category', category);
    if (eventDate) formData.append('eventDate', eventDate);
    if (externalMediaUrl) formData.append('externalMediaUrl', externalMediaUrl);
    formData.append('isPublished', String(isPublished !== false));
    if (file?.uri) {
      formData.append('media', {
        uri: file.uri,
        name: file.name || 'happening-media.jpg',
        type: file.mimeType || file.type || 'image/jpeg',
      });
    }

    const res = await apiClient.post('/admin/happenings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (data) => data,
    });
    return res.data;
  },
  async deleteHappening(id) {
    const res = await apiClient.delete(`/admin/happenings/${id}`);
    return res.data;
  },

  // Support Tickets
  async listSupportTickets(params = {}) {
    const res = await apiClient.get('/admin/support-tickets', { params });
    return res.data;
  },
  async updateSupportTicket(id, payload) {
    const res = await apiClient.patch(`/admin/support-tickets/${id}`, payload);
    return res.data;
  },
};
