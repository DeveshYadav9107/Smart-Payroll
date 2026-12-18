import axiosClient from './axiosClient.js';

export const paymentApi = {
  // Payment Gateway Config (Admin)
  async getPaymentConfig() {
    const res = await axiosClient.get('/admin/payment-config');
    return res.data;
  },
  async upsertPaymentConfig(payload) {
    const res = await axiosClient.put('/admin/payment-config', payload);
    return res.data;
  },
  async uploadQrImage(file) {
    const formData = new FormData();
    formData.append('qr', file);
    const res = await axiosClient.post('/admin/payment-config/qr', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  // Fee Records & Payment Verification (Admin)
  async listFeeRecords(params = {}) {
    const res = await axiosClient.get('/admin/fees/records', { params });
    return res.data;
  },
  async createFeeRecords(payload) {
    const res = await axiosClient.post('/admin/fees/records', payload);
    return res.data;
  },
  async updateFeeRecord(id, payload) {
    const res = await axiosClient.put(`/admin/fees/records/${id}`, payload);
    return res.data;
  },
  async deleteFeeRecord(id) {
    const res = await axiosClient.delete(`/admin/fees/records/${id}`);
    return res.data;
  },
  async listFeePayments(params = {}) {
    const res = await axiosClient.get('/admin/fees/payments', { params });
    return res.data;
  },
  async verifyFeePayment(id, status) {
    const res = await axiosClient.patch(`/admin/fees/payments/${id}/verify`, { status });
    return res.data;
  },
  async recordOfflinePayment(feeRecordId, payload) {
    const res = await axiosClient.post(`/admin/fees/records/${feeRecordId}/offline-payment`, payload);
    return res.data;
  },
};
