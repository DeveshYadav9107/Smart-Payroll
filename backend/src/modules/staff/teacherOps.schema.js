import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const STAFF_STUDENT_ATTENDANCE_STATUSES = [
  'PRESENT',
  'ABSENT',
  'HALF_DAY',
  'ON_LEAVE',
];

const optionalDateParam = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? undefined : v),
  z.coerce.date().optional()
);

export const eligibleAttendanceQuerySchema = z.object({
  date: optionalDateParam,
});

export const getStaffStudentAttendanceQuerySchema = z.object({
  className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
  section: z.string({ required_error: 'Section is required' }).trim().min(1).max(20),
  date: optionalDateParam,
});

export const bulkMarkStaffStudentAttendanceSchema = z.object({
  date: z.coerce.date({ required_error: 'Attendance date is required' }),
  className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
  section: z.string({ required_error: 'Section is required' }).trim().min(1).max(20),
  records: z
    .array(
      z.object({
        studentId: z.string().trim().min(1),
        status: z.enum(STAFF_STUDENT_ATTENDANCE_STATUSES),
        remarks: emptyStringToNull(z.string().trim().max(250)),
      })
    )
    .min(1, 'Provide at least one student attendance entry'),
});

export const staffTimetableQuerySchema = z.object({
  date: optionalDateParam,
});

export const staffTimetableOverrideSchema = z.object({
  timetableId: z.string({ required_error: 'Timetable slot ID is required' }).trim().min(1),
  date: z.coerce.date({ required_error: 'Target date is required' }),
  status: z.enum(['TEACHER_ABSENT', 'RESCHEDULED', 'NORMAL'], {
    required_error: 'Override status is required',
  }),
  note: emptyStringToNull(z.string().trim().max(250)),
});

export const staffDayAbsentSchema = z.object({
  date: z.coerce.date({ required_error: 'Target date is required' }),
  note: emptyStringToNull(z.string().trim().max(250)),
});

export const staffClearDayAbsentSchema = z.object({
  date: z.coerce.date({ required_error: 'Target date is required' }),
});
