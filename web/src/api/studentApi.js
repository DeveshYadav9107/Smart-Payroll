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
  async uploadPhoto(file) {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await axiosClient.post('/student/profile/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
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
  async downloadSingleFeeStatementBlob(feeRecordId) {
    const res = await axiosClient.get(`/student/fees/records/${feeRecordId}/statement-pdf`, {
      responseType: 'blob',
    });
    return res;
  },
  async listSupportTickets() {
    const res = await axiosClient.get('/student/support-tickets');
    return res.data;
  },
  async createSupportTicket(payload) {
    const res = await axiosClient.post('/student/support-tickets', payload);
    return res.data;
  },
  async listSupportTicketMessages(ticketId) {
    const res = await axiosClient.get(`/student/support-tickets/${ticketId}/messages`);
    return res.data;
  },
  async postSupportTicketMessage(ticketId, payload) {
    const res = await axiosClient.post(`/student/support-tickets/${ticketId}/messages`, payload);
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
  async applyScholarship(payloadOrSchemeId) {
    const payload =
      typeof payloadOrSchemeId === 'string'
        ? { schemeId: payloadOrSchemeId, confirmed: true }
        : payloadOrSchemeId;

    const formData = new FormData();
    formData.append('schemeId', payload.schemeId);
    formData.append('confirmed', String(payload.confirmed !== false));
    if (payload.feePaymentMode) formData.append('feePaymentMode', payload.feePaymentMode);
    if (payload.feeTransactionRef) formData.append('feeTransactionRef', payload.feeTransactionRef);
    if (payload.file) formData.append('proof', payload.file);

    const res = await axiosClient.post('/student/scholarships/apply', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  async requestScholarshipCancellation(applicationId, payload) {
    const res = await axiosClient.post(
      `/student/scholarships/${applicationId}/request-cancellation`,
      payload
    );
    return res.data;
  },

  // My Marks
  async getMyMarks() {
    const res = await axiosClient.get('/student/marks');
    return res.data;
  },

  // Multi-Year Results
  async getResults() {
    const res = await axiosClient.get('/student/results');
    return res.data;
  },

  // Fee Statements (JSON + PDF Blob)
  async listFeeStatements() {
    const res = await axiosClient.get('/student/fee-statements');
    return res.data;
  },
  async downloadLiveFeeStatementBlob() {
    const res = await axiosClient.get('/student/fee-statements/live/download', {
      responseType: 'blob',
    });
    return res;
  },
  async downloadFeeStatementBlob(id) {
    const res = await axiosClient.get(`/student/fee-statements/${id}/download`, {
      responseType: 'blob',
    });
    return res;
  },

  // School Happenings
  async listHappenings() {
    const res = await axiosClient.get('/happenings');
    return res.data;
  },

  // Know Your Authorities & My Subject Teachers
  async getDirectory() {
    const res = await axiosClient.get('/student/directory');
    return res.data;
  },
};
