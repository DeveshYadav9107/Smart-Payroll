import axiosClient from './axiosClient.js';

export const payrollApi = {
  async listPayroll(params = {}) {
    const res = await axiosClient.get('/payroll', { params });
    return res.data;
  },
  async generatePayroll(payload) {
    const res = await axiosClient.post('/payroll/generate', payload);
    return res.data;
  },
  async updatePayroll(id, payload) {
    const res = await axiosClient.patch(`/payroll/${id}`, payload);
    return res.data;
  },
  async updatePayrollStatus(id, status) {
    const res = await axiosClient.patch(`/payroll/${id}/status`, { status });
    return res.data;
  },
  async getReceipt(id) {
    const res = await axiosClient.get(`/payroll/${id}/receipt`);
    return res.data;
  },
  async deletePayroll(id) {
    const res = await axiosClient.delete(`/payroll/${id}`);
    return res.data;
  },
};
