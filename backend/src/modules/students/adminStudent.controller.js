import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  bulkMarkStudentAttendance,
  bulkUpsertExamResults,
  createExamSchedule,
  createNotificationAdmin,
  createStudent,
  createTimetableSlot,
  deleteExamSchedule,
  deleteNotificationAdmin,
  deleteStudent,
  deleteTimetableSlot,
  getStudentById,
  listAdminStudentLeaves,
  listExamResults,
  listExamSchedules,
  listNotificationsAdmin,
  listStudentAttendanceAdmin,
  listStudents,
  listTimetable,
  resetStudentPassword,
  reviewStudentLeave,
  toggleStudentStatus,
  updateExamSchedule,
  updateStudent,
  updateTimetableSlot,
  uploadStudentPhoto,
} from './adminStudent.service.js';

// Students CRUD
export const listStudentsController = asyncHandler(async (req, res) => {
  const data = await listStudents(req.validated.query);
  return sendSuccess(res, { statusCode: 200, message: 'Students fetched.', data });
});

export const getStudentByIdController = asyncHandler(async (req, res) => {
  const student = await getStudentById(req.validated.params.id);
  return sendSuccess(res, { statusCode: 200, message: 'Student fetched.', data: { student } });
});

export const createStudentController = asyncHandler(async (req, res) => {
  const student = await createStudent(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Student created.', data: { student } });
});

export const updateStudentController = asyncHandler(async (req, res) => {
  const student = await updateStudent(req.validated.params.id, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Student updated.', data: { student } });
});

export const uploadStudentPhotoAdminController = asyncHandler(async (req, res) => {
  const student = await uploadStudentPhoto(req.validated.params.id, req.file);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student photo uploaded.',
    data: { student },
  });
});

export const toggleStudentStatusController = asyncHandler(async (req, res) => {
  const student = await toggleStudentStatus(req.validated.params.id, req.body.isActive);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Student ${student.isActive ? 'activated' : 'deactivated'}.`,
    data: { student },
  });
});

export const resetStudentPasswordController = asyncHandler(async (req, res) => {
  const data = await resetStudentPassword(req.validated.params.id, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Student password reset.', data });
});

export const deleteStudentController = asyncHandler(async (req, res) => {
  const data = await deleteStudent(req.validated.params.id);
  return sendSuccess(res, { statusCode: 200, message: 'Student deleted.', data });
});

// Student Attendance
export const listStudentAttendanceController = asyncHandler(async (req, res) => {
  const records = await listStudentAttendanceAdmin(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student attendance fetched.',
    data: { records },
  });
});

export const bulkMarkStudentAttendanceController = asyncHandler(async (req, res) => {
  const data = await bulkMarkStudentAttendance({
    ...req.body,
    markedBy: req.user.id,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: `Saved attendance for ${data.count} student(s).`,
    data,
  });
});

// Timetable
export const listTimetableController = asyncHandler(async (req, res) => {
  const slots = await listTimetable(req.validated.query);
  return sendSuccess(res, { statusCode: 200, message: 'Timetable fetched.', data: { slots } });
});

export const createTimetableSlotController = asyncHandler(async (req, res) => {
  const data = await createTimetableSlot(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message:
      data.createdCount > 1
        ? `Created ${data.createdCount} timetable period slots.`
        : 'Timetable slot created.',
    data,
  });
});

export const updateTimetableSlotController = asyncHandler(async (req, res) => {
  const slot = await updateTimetableSlot(req.validated.params.id, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Timetable slot updated.', data: { slot } });
});

export const deleteTimetableSlotController = asyncHandler(async (req, res) => {
  const data = await deleteTimetableSlot(req.validated.params.id);
  return sendSuccess(res, { statusCode: 200, message: 'Timetable slot deleted.', data });
});

// Exams & Results
export const listExamSchedulesController = asyncHandler(async (req, res) => {
  const schedules = await listExamSchedules(req.validated.query);
  return sendSuccess(res, { statusCode: 200, message: 'Exam schedules fetched.', data: { schedules } });
});

export const createExamScheduleController = asyncHandler(async (req, res) => {
  const schedule = await createExamSchedule(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Exam schedule created.', data: { schedule } });
});

export const updateExamScheduleController = asyncHandler(async (req, res) => {
  const schedule = await updateExamSchedule(req.validated.params.id, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Exam schedule updated.', data: { schedule } });
});

export const deleteExamScheduleController = asyncHandler(async (req, res) => {
  const data = await deleteExamSchedule(req.validated.params.id);
  return sendSuccess(res, { statusCode: 200, message: 'Exam schedule deleted.', data });
});

export const listExamResultsController = asyncHandler(async (req, res) => {
  const results = await listExamResults(req.validated.query);
  return sendSuccess(res, { statusCode: 200, message: 'Exam results fetched.', data: { results } });
});

export const bulkUpsertExamResultsController = asyncHandler(async (req, res) => {
  const data = await bulkUpsertExamResults(req.body);
  return sendSuccess(res, { statusCode: 200, message: `Saved ${data.count} exam result(s).`, data });
});

// Student Leaves
export const listAdminStudentLeavesController = asyncHandler(async (req, res) => {
  const leaves = await listAdminStudentLeaves(req.validated.query);
  return sendSuccess(res, { statusCode: 200, message: 'Student leaves fetched.', data: { leaves } });
});

export const reviewStudentLeaveController = asyncHandler(async (req, res) => {
  const leave = await reviewStudentLeave(req.validated.params.id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Student leave ${leave.status.toLowerCase()}.`,
    data: { leave },
  });
});

// Notifications
export const listNotificationsAdminController = asyncHandler(async (_req, res) => {
  const notifications = await listNotificationsAdmin();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notifications fetched.',
    data: { notifications },
  });
});

export const createNotificationAdminController = asyncHandler(async (req, res) => {
  const notification = await createNotificationAdmin(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Notification broadcast sent.',
    data: { notification },
  });
});

export const deleteNotificationAdminController = asyncHandler(async (req, res) => {
  const data = await deleteNotificationAdmin(req.validated.params.id);
  return sendSuccess(res, { statusCode: 200, message: 'Notification deleted.', data });
});
