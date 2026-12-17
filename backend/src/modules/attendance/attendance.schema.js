import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const ATTENDANCE_STATUSES = [
  'PRESENT',
  'ABSENT',
  'HALF_DAY',
  'ON_LEAVE',
  'HOLIDAY',
];

const optionalDateTime = z.preprocess((v) => {
  if (v === '' || v === null || v === undefined) return null;
  return v;
}, z.coerce.date().nullable().optional());

export const listAdminAttendanceQuerySchema = z.object({
  date: z.string().trim().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  employeeId: z.string().trim().optional(),
  departmentId: z.string().trim().optional(),
  status: z.enum(ATTENDANCE_STATUSES).optional(),
});

export const markAttendanceSchema = z.object({
  employeeId: z.string({ required_error: 'Employee ID is required' }).trim().min(1),
  date: z.coerce.date({ required_error: 'Date is required' }),
  status: z.enum(ATTENDANCE_STATUSES, {
    required_error: 'Attendance status is required',
  }),
  punchInTime: optionalDateTime,
  punchOutTime: optionalDateTime,
  remarks: emptyStringToNull(z.string().trim().max(250)),
});

export const listCorrectionsQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
});

export const reviewCorrectionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED'], {
    required_error: 'Review status must be APPROVED or REJECTED',
  }),
  adminRemarks: emptyStringToNull(z.string().trim().max(300)),
});

export const runSchedulerSchema = z.object({
  date: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.coerce.date().nullable().optional()
  ),
});
