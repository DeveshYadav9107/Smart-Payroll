import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  bulkUpsertStaffMarks,
  createStaffSubjectExam,
  createTeacherSubjectAssignment,
  deleteTeacherSubjectAssignment,
  getAdminClassRosterAndTeachers,
  getStaffActiveAssignments,
  getStaffMarksEntries,
  getStudentMarksSummary,
  listStaffClassSections,
  listStaffSafeStudents,
  listStaffSubjectExams,
  listTeacherSubjectAssignments,
  updateStaffSubjectExam,
} from './marks.service.js';

// Admin Teacher Subject Assignment Controllers
export const listTeacherAssignmentsController = asyncHandler(async (req, res) => {
  const assignments = await listTeacherSubjectAssignments(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Teacher subject assignments fetched.',
    data: { assignments },
  });
});

export const createTeacherAssignmentController = asyncHandler(async (req, res) => {
  const assignment = await createTeacherSubjectAssignment(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subject assigned to teacher successfully.',
    data: { assignment },
  });
});

export const deleteTeacherAssignmentController = asyncHandler(async (req, res) => {
  const data = await deleteTeacherSubjectAssignment(req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Teacher subject assignment removed.',
    data,
  });
});

export const getAdminClassRosterController = asyncHandler(async (req, res) => {
  const data = await getAdminClassRosterAndTeachers(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Class roster and assigned teachers fetched.',
    data,
  });
});

// Staff Strictly Scoped Marks Controllers
export const listMyAssignmentsController = asyncHandler(async (req, res) => {
  const assignments = await getStaffActiveAssignments(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Assigned subjects fetched.',
    data: { assignments },
  });
});

export const listStaffClassesController = asyncHandler(async (req, res) => {
  const classes = await listStaffClassSections(req.user.id);
  return sendSuccess(res, { statusCode: 200, message: 'Assigned classes fetched.', data: { classes } });
});

export const listStaffStudentsController = asyncHandler(async (req, res) => {
  const students = await listStaffSafeStudents(req.user.id, req.validated.query);
  return sendSuccess(res, { statusCode: 200, message: 'Students fetched.', data: { students } });
});

export const listStaffSubjectsController = asyncHandler(async (req, res) => {
  const subjects = await listStaffSubjectExams(req.user.id, req.validated.query);
  return sendSuccess(res, { statusCode: 200, message: 'Subject exams fetched.', data: { subjects } });
});

export const createStaffSubjectController = asyncHandler(async (req, res) => {
  const subject = await createStaffSubjectExam(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subject exam created.',
    data: { subject },
  });
});

export const updateStaffSubjectController = asyncHandler(async (req, res) => {
  const subject = await updateStaffSubjectExam(
    req.user.id,
    req.validated.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Subject exam updated.',
    data: { subject },
  });
});

export const getStaffMarksEntriesController = asyncHandler(async (req, res) => {
  const data = await getStaffMarksEntries(req.user.id, req.validated.query.examScheduleId);
  return sendSuccess(res, { statusCode: 200, message: 'Student mark sheet loaded.', data });
});

export const bulkUpsertStaffMarksController = asyncHandler(async (req, res) => {
  const data = await bulkUpsertStaffMarks(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Saved marks for ${data.count} student(s).`,
    data,
  });
});

export const getStudentMarksController = asyncHandler(async (req, res) => {
  const data = await getStudentMarksSummary(req.user.id);
  return sendSuccess(res, { statusCode: 200, message: 'Student marks loaded.', data });
});
