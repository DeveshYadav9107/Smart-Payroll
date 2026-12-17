import axiosClient from './axiosClient.js';

export const studentApi = {
  async getDashboard() {
    const res = await axiosClient.get('/student/dashboard');
    return res.data;
  },
  async getProfile() {
    const res = await axiosClient.get('/student/profile');
    return res.data;
  },
  async updateProfile(payload) {
    const res = await axiosClient.put('/student/profile', payload);
    return res.data;
  },
  async getAttendance(params = {}) {
    const res = await axiosClient.get('/student/attendance', { params });
    return res.data;
  },
  async getTimetable() {
    const res = await axiosClient.get('/student/timetable');
    return res.data;
  },
  async getExams() {
    const res = await axiosClient.get('/student/exams');
    return res.data;
  },
  async listLeaves() {
    const res = await axiosClient.get('/student/leaves');
    return res.data;
  },
  async applyLeave(payload) {
    const res = await axiosClient.post('/student/leaves', payload);
    return res.data;
  },
  async cancelLeave(id) {
    const res = await axiosClient.delete(`/student/leaves/${id}`);
    return res.data;
  },
  async listNotifications() {
    const res = await axiosClient.get('/student/notifications');
    return res.data;
  },
  async listFees() {
    const res = await axiosClient.get('/student/fees');
    return res.data;
  },
  async getPaymentConfig() {
    const res = await axiosClient.get('/student/fees/payment-config');
    return res.data;
  },
  async submitFeePayment({ feeRecordId, amount, paymentMethod, transactionRef, file }) {
    const formData = new FormData();
    formData.append('feeRecordId', feeRecordId);
    formData.append('amount', String(amount));
    formData.append('paymentMethod', paymentMethod);
    if (transactionRef) formData.append('transactionRef', transactionRef);
    if (file) formData.append('proof', file);

    const res = await axiosClient.post('/student/fees/pay', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  async getFeeReceipt(paymentId) {
    const res = await axiosClient.get(`/student/fees/payments/${paymentId}/receipt`);
    return res.data;
  },
  async listSupportTickets() {
    const res = await axiosClient.get('/student/support-tickets');
    return res.data;
  },
  async createSupportTicket(payload) {
    const res = await axiosClient.post('/student/support-tickets', payload);
    return res.data;
  },

  // Transport & Facilities
  async getTransportRoutes() {
    const res = await axiosClient.get('/student/transport/routes');
    return res.data;
  },
  async optInTransport(payload) {
    const res = await axiosClient.post('/student/transport/opt-in', payload);
    return res.data;
  },
  async optOutTransport() {
    const res = await axiosClient.post('/student/transport/opt-out', {});
    return res.data;
  },

  // Scholarships
  async getScholarships() {
    const res = await axiosClient.get('/student/scholarships');
    return res.data;
  },
  async applyScholarship(schemeId) {
    const res = await axiosClient.post('/student/scholarships/apply', { schemeId });
    return res.data;
  },

  // My Marks
  async getMyMarks() {
    const res = await axiosClient.get('/student/marks');
    return res.data;
  },
};
