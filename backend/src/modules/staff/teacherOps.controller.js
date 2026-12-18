import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { listActiveAuthoritiesPublic } from '../authorities/authority.service.js';
import {
  bulkMarkStaffStudentAttendance,
  clearStaffDayAbsent,
  getEligibleFirstPeriodClasses,
  getStaffClassStudentAttendance,
  getStaffTimetableWithOverrides,
  markStaffDayAbsent,
  setStaffTimetablePeriodOverride,
} from './teacherOps.service.js';

export const getStaffAuthoritiesController = asyncHandler(async (_req, res) => {
  const authorities = await listActiveAuthoritiesPublic();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'School authorities fetched.',
    data: { authorities },
  });
});

export const getEligibleAttendanceClassesController = asyncHandler(async (req, res) => {
  const data = await getEligibleFirstPeriodClasses(req.user.id, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Eligible Period-1 classes fetched.',
    data,
  });
});

export const getStaffStudentAttendanceController = asyncHandler(async (req, res) => {
  const data = await getStaffClassStudentAttendance(req.user.id, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Class student attendance fetched.',
    data,
  });
});

export const bulkMarkStaffStudentAttendanceController = asyncHandler(async (req, res) => {
  const data = await bulkMarkStaffStudentAttendance(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Saved attendance for ${data.count} student(s) in ${data.className}-${data.section}.`,
    data,
  });
});

export const getStaffTimetableController = asyncHandler(async (req, res) => {
  const data = await getStaffTimetableWithOverrides(req.user.id, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Teacher timetable fetched.',
    data,
  });
});

export const setStaffTimetableOverrideController = asyncHandler(async (req, res) => {
  const data = await setStaffTimetablePeriodOverride(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message:
      data.status === 'NORMAL'
        ? 'Class period restored to normal schedule.'
        : 'Timetable availability updated.',
    data: { override: data },
  });
});

export const markStaffDayAbsentController = asyncHandler(async (req, res) => {
  const data = await markStaffDayAbsent(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Marked ${data.count} period(s) on ${data.dayOfWeek} (${data.date}) as Teacher Absent.`,
    data,
  });
});

export const clearStaffDayAbsentController = asyncHandler(async (req, res) => {
  const data = await clearStaffDayAbsent(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Restored ${data.count} period(s) on ${data.dayOfWeek} (${data.date}).`,
    data,
  });
});
