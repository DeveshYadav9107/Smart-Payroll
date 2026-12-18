import axiosClient from './axiosClient.js';

export const staffApi = {
  async getDashboard() {
    const res = await axiosClient.get('/staff/dashboard');
    return res.data;
  },
  async getProfile() {
    const res = await axiosClient.get('/staff/profile');
    return res.data;
  },
  async updateProfile(payload) {
    const res = await axiosClient.put('/staff/profile', payload);
    return res.data;
  },
  async uploadPhoto(file) {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await axiosClient.post('/staff/profile/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  // Attendance & Corrections
  async getTodayAttendance() {
    const res = await axiosClient.get('/staff/attendance/today');
    return res.data;
  },
  async punchIn(payload = {}) {
    const res = await axiosClient.post('/staff/attendance/punch-in', payload);
    return res.data;
  },
  async punchOut(payload = {}) {
    const res = await axiosClient.post('/staff/attendance/punch-out', payload);
    return res.data;
  },
  async getAttendanceHistory(params = {}) {
    const res = await axiosClient.get('/staff/attendance/history', { params });
    return res.data;
  },
  async listCorrections() {
    const res = await axiosClient.get('/staff/attendance/corrections');
    return res.data;
  },
  async submitCorrection(payload) {
    const res = await axiosClient.post('/staff/attendance/corrections', payload);
    return res.data;
  },

  // Leaves
  async listLeaves() {
    const res = await axiosClient.get('/staff/leaves');
    return res.data;
  },
  async applyLeave(payload) {
    const res = await axiosClient.post('/staff/leaves', payload);
    return res.data;
  },
  async cancelLeave(id) {
    const res = await axiosClient.delete(`/staff/leaves/${id}`);
    return res.data;
  },

  // Payslips
  async listPayslips(params = {}) {
    const res = await axiosClient.get('/staff/payroll/payslips', { params });
    return res.data;
  },
  async getPayslipReceipt(id) {
    const res = await axiosClient.get(`/staff/payroll/payslips/${id}/receipt`);
    return res.data;
  },

  // Documents
  async listDocuments() {
    const res = await axiosClient.get('/staff/documents');
    return res.data;
  },
  async uploadDocument({ title, documentType, file }) {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('documentType', documentType);
    formData.append('file', file);
    const res = await axiosClient.post('/staff/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  async getDocumentDownloadUrl(id) {
    const res = await axiosClient.get(`/staff/documents/${id}/download-url`);
    return res.data;
  },
  async deleteDocument(id) {
    const res = await axiosClient.delete(`/staff/documents/${id}`);
    return res.data;
  },

  // Support Tickets
  async listSupportTickets() {
    const res = await axiosClient.get('/staff/support-tickets');
    return res.data;
  },
  async createSupportTicket(payload) {
    const res = await axiosClient.post('/staff/support-tickets', payload);
    return res.data;
  },
  async listSupportTicketMessages(ticketId) {
    const res = await axiosClient.get(`/staff/support-tickets/${ticketId}/messages`);
    return res.data;
  },
  async postSupportTicketMessage(ticketId, payload) {
    const res = await axiosClient.post(`/staff/support-tickets/${ticketId}/messages`, payload);
    return res.data;
  },

  // Student Marks Entry
  async listMyMarkAssignments() {
    const res = await axiosClient.get('/staff/marks/my-assignments');
    return res.data;
  },
  async listMarkClasses() {
    const res = await axiosClient.get('/staff/marks/classes');
    return res.data;
  },
  async listMarkStudents(params = {}) {
    const res = await axiosClient.get('/staff/marks/students', { params });
    return res.data;
  },
  async listMarkSubjects(params = {}) {
    const res = await axiosClient.get('/staff/marks/subjects', { params });
    return res.data;
  },
  async createMarkSubject(payload) {
    const res = await axiosClient.post('/staff/marks/subjects', payload);
    return res.data;
  },
  async updateMarkSubject(id, payload) {
    const res = await axiosClient.put(`/staff/marks/subjects/${id}`, payload);
    return res.data;
  },
  async getMarkEntries(examScheduleId) {
    const res = await axiosClient.get('/staff/marks/entries', {
      params: { examScheduleId },
    });
    return res.data;
  },
  async bulkSaveMarks(payload) {
    const res = await axiosClient.post('/staff/marks/entries/bulk', payload);
    return res.data;
  },

  // Scoped Class/Subject Announcements
  async listAnnouncements() {
    const res = await axiosClient.get('/staff/announcements');
    return res.data;
  },
  async createAnnouncement(payload) {
    const res = await axiosClient.post('/staff/announcements', payload);
    return res.data;
  },
  async deleteAnnouncement(id) {
    const res = await axiosClient.delete(`/staff/announcements/${id}`);
    return res.data;
  },

  // First-Period Student Attendance
  async getStudentAttendanceEligible(params = {}) {
    const res = await axiosClient.get('/staff/student-attendance/eligible', { params });
    return res.data;
  },
  async getStudentAttendance(params = {}) {
    const res = await axiosClient.get('/staff/student-attendance', { params });
    return res.data;
  },
  async bulkMarkStudentAttendance(payload) {
    const res = await axiosClient.post('/staff/student-attendance/bulk-mark', payload);
    return res.data;
  },

  // Teacher Timetable & Class Availability
  async getTimetable(params = {}) {
    const res = await axiosClient.get('/staff/timetable', { params });
    return res.data;
  },
  async setTimetableOverride(payload) {
    const res = await axiosClient.post('/staff/timetable/override', payload);
    return res.data;
  },
  async markDayAbsent(payload) {
    const res = await axiosClient.post('/staff/timetable/mark-day-absent', payload);
    return res.data;
  },
  async clearDayAbsent(payload) {
    const res = await axiosClient.post('/staff/timetable/clear-day-absent', payload);
    return res.data;
  },

  // Campus Happenings
  async listHappenings() {
    const res = await axiosClient.get('/staff/happenings');
    return res.data;
  },
  async createHappening({ title, description, category, eventDate, externalMediaUrl, isPublished, file }) {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('category', category);
    if (eventDate) formData.append('eventDate', eventDate);
    if (externalMediaUrl) formData.append('externalMediaUrl', externalMediaUrl);
    formData.append('isPublished', String(isPublished !== false));
    if (file) formData.append('media', file);
    const res = await axiosClient.post('/staff/happenings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  async updateHappening(
    id,
    { title, description, category, eventDate, externalMediaUrl, isPublished, file }
  ) {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('category', category);
    if (eventDate) formData.append('eventDate', eventDate);
    formData.append('externalMediaUrl', externalMediaUrl || '');
    formData.append('isPublished', String(isPublished !== false));
    if (file) formData.append('media', file);
    const res = await axiosClient.put(`/staff/happenings/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  async deleteHappening(id) {
    const res = await axiosClient.delete(`/staff/happenings/${id}`);
    return res.data;
  },

  // Know Your Authorities
  async listAuthorities() {
    const res = await axiosClient.get('/staff/authorities');
    return res.data;
  },
};
