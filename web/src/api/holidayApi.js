import axiosClient from './axiosClient.js';

export const holidayApi = {
  async listHolidays(params = {}) {
    const res = await axiosClient.get('/holidays', { params });
    return res.data;
  },
  async createHoliday(payload) {
    const res = await axiosClient.post('/holidays', payload);
    return res.data;
  },
  async updateHoliday(id, payload) {
    const res = await axiosClient.put(`/holidays/${id}`, payload);
    return res.data;
  },
  async deleteHoliday(id) {
    const res = await axiosClient.delete(`/holidays/${id}`);
    return res.data;
  },
};
