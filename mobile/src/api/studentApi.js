import apiClient from './apiClient';

export const studentApi = {
  async getDashboard() {
    const res = await apiClient.get('/student/dashboard');
    return res.data;
  },
  async getProfile() {
    const res = await apiClient.get('/student/profile');
    return res.data;
  },
  async updateProfile(payload) {
    const res = await apiClient.put('/student/profile', payload);
    return res.data;
  },
  async uploadPhoto(fileAsset) {
    const formData = new FormData();
    formData.append('photo', {
      uri: fileAsset.uri,
      name: fileAsset.name || 'profile-photo.jpg',
      type: fileAsset.mimeType || fileAsset.type || 'image/jpeg',
    });

    const res = await apiClient.post('/student/profile/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (data) => data,
    });
    return res.data;
  },
  async getAttendance(params = {}) {
    const res = await apiClient.get('/student/attendance', { params });
    return res.data;
  },
  async getTimetable() {
    const res = await apiClient.get('/student/timetable');
    return res.data;
  },
  async getExams() {
    const res = await apiClient.get('/student/exams');
    return res.data;
  },
  async listLeaves() {
    const res = await apiClient.get('/student/leaves');
    return res.data;
  },
  async applyLeave(payload) {
    const res = await apiClient.post('/student/leaves', payload);
    return res.data;
  },
  async cancelLeave(id) {
    const res = await apiClient.delete(`/student/leaves/${id}`);
    return res.data;
  },
  async listNotifications() {
    const res = await apiClient.get('/student/notifications');
    return res.data;
  },
  async listFees() {
    const res = await apiClient.get('/student/fees');
    return res.data;
  },
  async getPaymentConfig() {
    const res = await apiClient.get('/student/fees/payment-config');
    return res.data;
  },
  async submitFeePayment({ feeRecordId, amount, paymentMethod, transactionRef, file }) {
    const formData = new FormData();
    formData.append('feeRecordId', feeRecordId);
    formData.append('amount', String(amount));
    formData.append('paymentMethod', paymentMethod);
    if (transactionRef) {
      formData.append('transactionRef', transactionRef);
    }
    if (file?.uri) {
      formData.append('proof', {
        uri: file.uri,
        name: file.name || 'payment-proof.jpg',
        type: file.mimeType || file.type || 'image/jpeg',
      });
    }

    const res = await apiClient.post('/student/fees/pay', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (data) => data,
    });
    return res.data;
  },
  async getFeeReceipt(paymentId) {
    const res = await apiClient.get(`/student/fees/payments/${paymentId}/receipt`);
    return res.data;
  },
  async listFeeStatements() {
    const res = await apiClient.get('/student/fee-statements');
    return res.data;
  },
  async getTransportRoutes() {
    const res = await apiClient.get('/student/transport/routes');
    return res.data;
  },
  async optInTransport(payload) {
    const res = await apiClient.post('/student/transport/opt-in', payload);
    return res.data;
  },
  async optOutTransport() {
    const res = await apiClient.post('/student/transport/opt-out', {});
    return res.data;
  },
  async getScholarships() {
    const res = await apiClient.get('/student/scholarships');
    return res.data;
  },
  async applyScholarship(schemeId) {
    const res = await apiClient.post('/student/scholarships/apply', { schemeId });
    return res.data;
  },
  async getMyMarks() {
    const res = await apiClient.get('/student/marks');
    return res.data;
  },
  async getResults() {
    const res = await apiClient.get('/student/results');
    return res.data;
  },
  async listHappenings() {
    const res = await apiClient.get('/happenings');
    return res.data;
  },
  async getDirectory() {
    const res = await apiClient.get('/student/directory');
    return res.data;
  },
  async listSupportTickets() {
    const res = await apiClient.get('/student/support-tickets');
    return res.data;
  },
  async createSupportTicket(payload) {
    const res = await apiClient.post('/student/support-tickets', payload);
    return res.data;
  },
};
