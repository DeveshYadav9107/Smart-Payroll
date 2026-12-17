import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  listAdminAttendance,
  listAllCorrections,
  markEmployeeAttendance,
  reviewAttendanceCorrection,
  triggerAttendanceScheduler,
} from './attendance.service.js';

export const listAdminAttendanceController = asyncHandler(async (req, res) => {
  const records = await listAdminAttendance(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance logs fetched.',
    data: { records },
  });
});

export const markEmployeeAttendanceController = asyncHandler(async (req, res) => {
  const record = await markEmployeeAttendance(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employee attendance saved.',
    data: { record },
  });
});

export const listAllCorrectionsController = asyncHandler(async (req, res) => {
  const corrections = await listAllCorrections(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance corrections fetched.',
    data: { corrections },
  });
});

export const reviewAttendanceCorrectionController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const correction = await reviewAttendanceCorrection(id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Correction request ${correction.status.toLowerCase()}.`,
    data: { correction },
  });
});

export const runSchedulerController = asyncHandler(async (req, res) => {
  const summary = await triggerAttendanceScheduler(req.body?.date || null);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daily auto-attendance scheduler executed.',
    data: { summary },
  });
});
