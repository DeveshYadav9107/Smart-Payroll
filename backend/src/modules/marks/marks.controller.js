import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  bulkUpsertStaffMarks,
  createStaffSubjectExam,
  getStaffMarksEntries,
  getStudentMarksSummary,
  listStaffClassSections,
  listStaffSafeStudents,
  listStaffSubjectExams,
} from './marks.service.js';

export const listStaffClassesController = asyncHandler(async (_req, res) => {
  const classes = await listStaffClassSections();
  return sendSuccess(res, { statusCode: 200, message: 'Classes fetched.', data: { classes } });
});

export const listStaffStudentsController = asyncHandler(async (req, res) => {
  const students = await listStaffSafeStudents(req.validated.query);
  return sendSuccess(res, { statusCode: 200, message: 'Students fetched.', data: { students } });
});

export const listStaffSubjectsController = asyncHandler(async (req, res) => {
  const subjects = await listStaffSubjectExams(req.validated.query);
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

export const getStaffMarksEntriesController = asyncHandler(async (req, res) => {
  const data = await getStaffMarksEntries(req.validated.query.examScheduleId);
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
