import axiosClient from './axiosClient.js';

export const employeeApi = {
  async listEmployees(params = {}) {
    const res = await axiosClient.get('/employees', { params });
    return res.data;
  },
  async getEmployee(id) {
    const res = await axiosClient.get(`/employees/${id}`);
    return res.data;
  },
  async createEmployee(payload) {
    const res = await axiosClient.post('/employees', payload);
    return res.data;
  },
  async updateEmployee(id, payload) {
    const res = await axiosClient.put(`/employees/${id}`, payload);
    return res.data;
  },
  async toggleEmployeeStatus(id, isActive) {
    const res = await axiosClient.patch(`/employees/${id}/status`, { isActive });
    return res.data;
  },
  async deleteEmployee(id) {
    const res = await axiosClient.delete(`/employees/${id}`);
    return res.data;
  },
  async uploadEmployeePhoto(id, file) {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await axiosClient.post(`/employees/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};
