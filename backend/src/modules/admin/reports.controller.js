import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  getAttendanceReport,
  getLeavesReport,
  getPayrollReport,
} from './reports.service.js';

export const attendanceReportController = asyncHandler(async (req, res) => {
  const data = await getAttendanceReport(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance report generated.',
    data,
  });
});

export const payrollReportController = asyncHandler(async (req, res) => {
  const data = await getPayrollReport(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payroll report generated.',
    data,
  });
});

export const leavesReportController = asyncHandler(async (req, res) => {
  const data = await getLeavesReport(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leaves report generated.',
    data,
  });
});
