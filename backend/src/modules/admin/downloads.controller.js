import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  generateAttendanceCsv,
  generateEmployeesCsv,
  generateLeavesCsv,
  generatePayrollCsv,
  generateStudentsCsv,
} from './downloads.service.js';

function sendCsvResponse(res, filename, csvContent) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csvContent);
}

export const downloadEmployeesCsvController = asyncHandler(async (_req, res) => {
  const csv = await generateEmployeesCsv();
  return sendCsvResponse(res, 'employees.csv', csv);
});

export const downloadAttendanceCsvController = asyncHandler(async (req, res) => {
  const { month, year } = req.validated.query;
  const csv = await generateAttendanceCsv({ month, year });
  const filename = `attendance-${year}-${String(month).padStart(2, '0')}.csv`;
  return sendCsvResponse(res, filename, csv);
});

export const downloadPayrollCsvController = asyncHandler(async (req, res) => {
  const { month, year } = req.validated.query;
  const csv = await generatePayrollCsv({ month, year });
  const filename = `payroll-${year}-${String(month).padStart(2, '0')}.csv`;
  return sendCsvResponse(res, filename, csv);
});

export const downloadLeavesCsvController = asyncHandler(async (req, res) => {
  const { year } = req.validated.query;
  const csv = await generateLeavesCsv({ year });
  return sendCsvResponse(res, `leaves-${year}.csv`, csv);
});

export const downloadStudentsCsvController = asyncHandler(async (_req, res) => {
  const csv = await generateStudentsCsv();
  return sendCsvResponse(res, 'students.csv', csv);
});
