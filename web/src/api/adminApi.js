import axiosClient from './axiosClient.js';

export const adminApi = {
  async getDashboard() {
    const res = await axiosClient.get('/admin/dashboard');
    return res.data;
  },

  // School Profile
  async getSchoolProfile() {
    const res = await axiosClient.get('/admin/school');
    return res.data;
  },
  async upsertSchoolProfile(payload) {
    const res = await axiosClient.put('/admin/school', payload);
    return res.data;
  },
  async uploadSchoolLogo(file) {
    const formData = new FormData();
    formData.append('logo', file);
    const res = await axiosClient.post('/admin/school/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  // Number Series
  async listNumberSeries() {
    const res = await axiosClient.get('/admin/number-series');
    return res.data;
  },
  async createNumberSeries(payload) {
    const res = await axiosClient.post('/admin/number-series', payload);
    return res.data;
  },
  async updateNumberSeries(id, payload) {
    const res = await axiosClient.put(`/admin/number-series/${id}`, payload);
    return res.data;
  },
  async deleteNumberSeries(id) {
    const res = await axiosClient.delete(`/admin/number-series/${id}`);
    return res.data;
  },

  // Departments
  async listDepartments(params = {}) {
    const res = await axiosClient.get('/admin/departments', { params });
    return res.data;
  },
  async createDepartment(payload) {
    const res = await axiosClient.post('/admin/departments', payload);
    return res.data;
  },
  async updateDepartment(id, payload) {
    const res = await axiosClient.put(`/admin/departments/${id}`, payload);
    return res.data;
  },
  async deleteDepartment(id) {
    const res = await axiosClient.delete(`/admin/departments/${id}`);
    return res.data;
  },

  // Staff Credentials
  async listStaffCredentials(params = {}) {
    const res = await axiosClient.get('/admin/staff-credentials', { params });
    return res.data;
  },
  async resetStaffPassword(id, payload) {
    const res = await axiosClient.patch(`/admin/staff-credentials/${id}/reset-password`, payload);
    return res.data;
  },
  async updateStaffId(id, payload) {
    const res = await axiosClient.patch(`/admin/staff-credentials/${id}/staff-id`, payload);
    return res.data;
  },
  async verifyStaffAccount(id) {
    const res = await axiosClient.patch(`/admin/staff-credentials/${id}/verify`);
    return res.data;
  },

  // Admin Attendance & Corrections
  async listAttendance(params = {}) {
    const res = await axiosClient.get('/admin/attendance', { params });
    return res.data;
  },
  async markAttendance(payload) {
    const res = await axiosClient.post('/admin/attendance/mark', payload);
    return res.data;
  },
  async listAttendanceCorrections(params = {}) {
    const res = await axiosClient.get('/admin/attendance/corrections', { params });
    return res.data;
  },
  async reviewAttendanceCorrection(id, payload) {
    const res = await axiosClient.patch(`/admin/attendance/corrections/${id}/review`, payload);
    return res.data;
  },
  async runAttendanceScheduler(date = null) {
    const res = await axiosClient.post('/admin/attendance/run-scheduler', date ? { date } : {});
    return res.data;
  },

  // Admin Staff Leave Approvals
  async listLeaves(params = {}) {
    const res = await axiosClient.get('/admin/leaves', { params });
    return res.data;
  },
  async reviewLeave(id, payload) {
    const res = await axiosClient.patch(`/admin/leaves/${id}/review`, payload);
    return res.data;
  },

  // Admin Reports
  async getAttendanceReport(params = {}) {
    const res = await axiosClient.get('/admin/reports/attendance', { params });
    return res.data;
  },
  async getPayrollReport(params = {}) {
    const res = await axiosClient.get('/admin/reports/payroll', { params });
    return res.data;
  },
  async getLeavesReport(params = {}) {
    const res = await axiosClient.get('/admin/reports/leaves', { params });
    return res.data;
  },

  // Admin Support Tickets
  async listSupportTickets(params = {}) {
    const res = await axiosClient.get('/admin/support-tickets', { params });
    return res.data;
  },
  async updateSupportTicket(id, payload) {
    const res = await axiosClient.patch(`/admin/support-tickets/${id}`, payload);
    return res.data;
  },
  async listSupportTicketMessages(ticketId) {
    const res = await axiosClient.get(`/admin/support-tickets/${ticketId}/messages`);
    return res.data;
  },
  async postSupportTicketMessage(ticketId, payload) {
    const res = await axiosClient.post(`/admin/support-tickets/${ticketId}/messages`, payload);
    return res.data;
  },

  // CSV Downloads (in-memory stream -> Blob)
  async downloadCsv(endpoint, params = {}) {
    const res = await axiosClient.get(`/admin/downloads/${endpoint}`, {
      params,
      responseType: 'blob',
    });
    return res;
  },

  // Admin Students CRUD & Academics
  async listStudents(params = {}) {
    const res = await axiosClient.get('/admin/students', { params });
    return res.data;
  },
  async createStudent(payload) {
    const res = await axiosClient.post('/admin/students', payload);
    return res.data;
  },
  async updateStudent(id, payload) {
    const res = await axiosClient.put(`/admin/students/${id}`, payload);
    return res.data;
  },
  async toggleStudentStatus(id, isActive) {
    const res = await axiosClient.patch(`/admin/students/${id}/status`, { isActive });
    return res.data;
  },
  async resetStudentPassword(id, newPassword) {
    const res = await axiosClient.patch(`/admin/students/${id}/reset-password`, {
      newPassword,
    });
    return res.data;
  },
  async deleteStudent(id) {
    const res = await axiosClient.delete(`/admin/students/${id}`);
    return res.data;
  },

  // Student Attendance
  async listStudentAttendance(params = {}) {
    const res = await axiosClient.get('/admin/students/attendance', { params });
    return res.data;
  },
  async bulkMarkStudentAttendance(payload) {
    const res = await axiosClient.post('/admin/students/attendance/bulk-mark', payload);
    return res.data;
  },

  // Timetable
  async listTimetable(params = {}) {
    const res = await axiosClient.get('/admin/timetable', { params });
    return res.data;
  },
  async createTimetableSlot(payload) {
    const res = await axiosClient.post('/admin/timetable', payload);
    return res.data;
  },
  async updateTimetableSlot(id, payload) {
    const res = await axiosClient.put(`/admin/timetable/${id}`, payload);
    return res.data;
  },
  async deleteTimetableSlot(id) {
    const res = await axiosClient.delete(`/admin/timetable/${id}`);
    return res.data;
  },

  // Exams & Results
  async listExamSchedules(params = {}) {
    const res = await axiosClient.get('/admin/exams/schedules', { params });
    return res.data;
  },
  async createExamSchedule(payload) {
    const res = await axiosClient.post('/admin/exams/schedules', payload);
    return res.data;
  },
  async updateExamSchedule(id, payload) {
    const res = await axiosClient.put(`/admin/exams/schedules/${id}`, payload);
    return res.data;
  },
  async deleteExamSchedule(id) {
    const res = await axiosClient.delete(`/admin/exams/schedules/${id}`);
    return res.data;
  },
  async listExamResults(params = {}) {
    const res = await axiosClient.get('/admin/exams/results', { params });
    return res.data;
  },
  async bulkUpsertExamResults(payload) {
    const res = await axiosClient.post('/admin/exams/results/bulk', payload);
    return res.data;
  },

  // Student Leaves
  async listStudentLeaves(params = {}) {
    const res = await axiosClient.get('/admin/student-leaves', { params });
    return res.data;
  },
  async reviewStudentLeave(id, payload) {
    const res = await axiosClient.patch(`/admin/student-leaves/${id}/review`, payload);
    return res.data;
  },

  // Notifications
  async listNotifications() {
    const res = await axiosClient.get('/admin/notifications');
    return res.data;
  },
  async createNotification(payload) {
    const res = await axiosClient.post('/admin/notifications', payload);
    return res.data;
  },
  async deleteNotification(id) {
    const res = await axiosClient.delete(`/admin/notifications/${id}`);
    return res.data;
  },

  // Transport & Facilities
  async listTransportRoutes() {
    const res = await axiosClient.get('/admin/transport/routes');
    return res.data;
  },
  async createTransportRoute(payload) {
    const res = await axiosClient.post('/admin/transport/routes', payload);
    return res.data;
  },
  async updateTransportRoute(id, payload) {
    const res = await axiosClient.put(`/admin/transport/routes/${id}`, payload);
    return res.data;
  },
  async deleteTransportRoute(id) {
    const res = await axiosClient.delete(`/admin/transport/routes/${id}`);
    return res.data;
  },
  async createTransportStop(routeId, payload) {
    const res = await axiosClient.post(`/admin/transport/routes/${routeId}/stops`, payload);
    return res.data;
  },
  async updateTransportStop(stopId, payload) {
    const res = await axiosClient.put(`/admin/transport/stops/${stopId}`, payload);
    return res.data;
  },
  async deleteTransportStop(stopId) {
    const res = await axiosClient.delete(`/admin/transport/stops/${stopId}`);
    return res.data;
  },
  async listTransportAllocations(params = {}) {
    const res = await axiosClient.get('/admin/transport/allocations', { params });
    return res.data;
  },

  // Scholarships
  async listScholarshipSchemes() {
    const res = await axiosClient.get('/admin/scholarships/schemes');
    return res.data;
  },
  async createScholarshipScheme(payload) {
    const res = await axiosClient.post('/admin/scholarships/schemes', payload);
    return res.data;
  },
  async updateScholarshipScheme(id, payload) {
    const res = await axiosClient.put(`/admin/scholarships/schemes/${id}`, payload);
    return res.data;
  },
  async deleteScholarshipScheme(id) {
    const res = await axiosClient.delete(`/admin/scholarships/schemes/${id}`);
    return res.data;
  },
  async listScholarshipAwards(params = {}) {
    const res = await axiosClient.get('/admin/scholarships/awards', { params });
    return res.data;
  },
  async awardScholarshipDirect(payload) {
    const res = await axiosClient.post('/admin/scholarships/awards', payload);
    return res.data;
  },
  async reviewScholarshipAward(id, payload) {
    const res = await axiosClient.patch(`/admin/scholarships/awards/${id}`, payload);
    return res.data;
  },
  async verifyScholarshipFee(id, payload) {
    const res = await axiosClient.patch(`/admin/scholarships/awards/${id}/verify-fee`, payload);
    return res.data;
  },
  async reviewScholarshipCancellation(id, payload) {
    const res = await axiosClient.patch(`/admin/scholarships/awards/${id}/cancellation`, payload);
    return res.data;
  },

  // Teacher Subject Assignments
  async listTeacherSubjects(params = {}) {
    const res = await axiosClient.get('/admin/teacher-subjects', { params });
    return res.data;
  },
  async getClassRosterAndTeachers(params = {}) {
    const res = await axiosClient.get('/admin/teacher-subjects/class-roster', { params });
    return res.data;
  },
  async createTeacherSubject(payload) {
    const res = await axiosClient.post('/admin/teacher-subjects', payload);
    return res.data;
  },
  async deleteTeacherSubject(id) {
    const res = await axiosClient.delete(`/admin/teacher-subjects/${id}`);
    return res.data;
  },

  // Student Profile Photo
  async uploadStudentPhoto(studentId, file) {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await axiosClient.post(`/admin/students/${studentId}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  // Fee Statements (Admin)
  async listFeeStatements(params = {}) {
    const res = await axiosClient.get('/admin/fee-statements', { params });
    return res.data;
  },
  async generateFeeStatement(payload) {
    const res = await axiosClient.post('/admin/fee-statements/generate', payload);
    return res.data;
  },
  async deleteFeeStatement(id) {
    const res = await axiosClient.delete(`/admin/fee-statements/${id}`);
    return res.data;
  },
  async downloadFeeStatementBlob(id) {
    const res = await axiosClient.get(`/admin/fee-statements/${id}/download`, {
      responseType: 'blob',
    });
    return res;
  },

  // Multi-Year Academic Results
  async listAcademicResults(params = {}) {
    const res = await axiosClient.get('/admin/academic-results', { params });
    return res.data;
  },
  async createAcademicResult(payload) {
    const res = await axiosClient.post('/admin/academic-results', payload);
    return res.data;
  },
  async updateAcademicResult(id, payload) {
    const res = await axiosClient.put(`/admin/academic-results/${id}`, payload);
    return res.data;
  },
  async deleteAcademicResult(id) {
    const res = await axiosClient.delete(`/admin/academic-results/${id}`);
    return res.data;
  },

  // Happenings
  async listHappenings() {
    const res = await axiosClient.get('/admin/happenings');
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
    const res = await axiosClient.post('/admin/happenings', formData, {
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
    const res = await axiosClient.put(`/admin/happenings/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  async deleteHappening(id) {
    const res = await axiosClient.delete(`/admin/happenings/${id}`);
    return res.data;
  },

  // School Authorities / Heads
  async listAuthorities() {
    const res = await axiosClient.get('/admin/authorities');
    return res.data;
  },
  async createAuthority(payload) {
    const res = await axiosClient.post('/admin/authorities', payload);
    return res.data;
  },
  async updateAuthority(id, payload) {
    const res = await axiosClient.put(`/admin/authorities/${id}`, payload);
    return res.data;
  },
  async uploadAuthorityPhoto(id, file) {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await axiosClient.post(`/admin/authorities/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  async deleteAuthority(id) {
    const res = await axiosClient.delete(`/admin/authorities/${id}`);
    return res.data;
  },
};
