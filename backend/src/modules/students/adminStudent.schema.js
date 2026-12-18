import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const STUDENT_ATTENDANCE_STATUSES = [
  'PRESENT',
  'ABSENT',
  'HALF_DAY',
  'ON_LEAVE',
  'HOLIDAY',
];

export const DAYS_OF_WEEK = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

const optionalDateSchema = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return null;
  return val;
}, z.coerce.date().nullable().optional());

export const listAdminStudentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  academicYear: z.string().trim().max(30).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

const baseStudentFields = {
  studentCode: emptyStringToNull(z.string().trim().min(2).max(40)),
  rollNumber: emptyStringToNull(z.string().trim().min(1).max(40)),
  firstName: z.string({ required_error: 'First name is required' }).trim().min(1).max(80),
  lastName: z.string({ required_error: 'Last name is required' }).trim().min(1).max(80),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Invalid email address')
    .toLowerCase(),
  phone: emptyStringToNull(z.string().trim().max(30)),
  className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
  section: z.string({ required_error: 'Section is required' }).trim().min(1).max(20),
  academicYear: z
    .string({ required_error: 'Academic year is required' })
    .trim()
    .min(4)
    .max(30),
  guardianName: emptyStringToNull(z.string().trim().max(100)),
  guardianPhone: emptyStringToNull(z.string().trim().max(30)),
  dateOfBirth: optionalDateSchema,
  gender: emptyStringToNull(z.string().trim().max(30)),
  address: emptyStringToNull(z.string().trim().max(300)),
};

export const createStudentSchema = z.object({
  ...baseStudentFields,
  password: z
    .string({ required_error: 'Initial password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(128),
});

export const updateStudentSchema = z.object({
  ...baseStudentFields,
});

export const toggleStudentStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive boolean is required' }),
});

export const resetStudentPasswordSchema = z.object({
  newPassword: z
    .string({ required_error: 'New password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(128),
});

// Student Attendance
export const listAdminStudentAttendanceQuerySchema = z.object({
  date: z.string().trim().optional(),
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  studentId: z.string().trim().optional(),
});

export const bulkMarkStudentAttendanceSchema = z.object({
  date: z.coerce.date({ required_error: 'Date is required' }),
  records: z
    .array(
      z.object({
        studentId: z.string().trim().min(1),
        status: z.enum(STUDENT_ATTENDANCE_STATUSES),
        remarks: emptyStringToNull(z.string().trim().max(250)),
      })
    )
    .min(1, 'At least one attendance record is required'),
});

// Timetable
export const listTimetableQuerySchema = z.object({
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  dayOfWeek: z.enum(DAYS_OF_WEEK).optional(),
});

const timetableBaseObjectSchema = z.object({
  className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
  section: z.string({ required_error: 'Section is required' }).trim().min(1).max(20),
  dayOfWeek: z.enum(DAYS_OF_WEEK).optional(),
  daysOfWeek: z.array(z.enum(DAYS_OF_WEEK)).min(1).max(6).optional(),
  periodNumber: z.coerce.number().int().min(1).max(15),
  startTime: z.string({ required_error: 'Start time is required' }).trim().min(1).max(20),
  endTime: z.string({ required_error: 'End time is required' }).trim().min(1).max(20),
  subject: z.string({ required_error: 'Subject is required' }).trim().min(1).max(80),
  employeeId: emptyStringToNull(z.string().trim().min(1)),
  teacherName: emptyStringToNull(z.string().trim().max(100)),
  roomNumber: emptyStringToNull(z.string().trim().max(30)),
});

export const createTimetableSchema = timetableBaseObjectSchema.refine(
  (d) => Boolean(d.dayOfWeek || (d.daysOfWeek && d.daysOfWeek.length > 0)),
  {
    message: 'Select at least one day of the week.',
    path: ['dayOfWeek'],
  }
);

export const updateTimetableSchema = z.object({
  className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
  section: z.string({ required_error: 'Section is required' }).trim().min(1).max(20),
  dayOfWeek: z.enum(DAYS_OF_WEEK, { required_error: 'Day of week is required' }),
  periodNumber: z.coerce.number().int().min(1).max(15),
  startTime: z.string({ required_error: 'Start time is required' }).trim().min(1).max(20),
  endTime: z.string({ required_error: 'End time is required' }).trim().min(1).max(20),
  subject: z.string({ required_error: 'Subject is required' }).trim().min(1).max(80),
  employeeId: emptyStringToNull(z.string().trim().min(1)),
  teacherName: emptyStringToNull(z.string().trim().max(100)),
  roomNumber: emptyStringToNull(z.string().trim().max(30)),
});

// Exams & Results
export const listExamSchedulesQuerySchema = z.object({
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  examName: z.string().trim().max(80).optional(),
});

const examScheduleBodySchema = z.object({
  examName: z.string({ required_error: 'Exam name is required' }).trim().min(2).max(100),
  className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
  section: z.string({ required_error: 'Section is required' }).trim().min(1).max(20),
  subject: z.string({ required_error: 'Subject is required' }).trim().min(1).max(80),
  examDate: z.coerce.date({ required_error: 'Exam date is required' }),
  startTime: z.string({ required_error: 'Start time is required' }).trim().min(1).max(20),
  endTime: z.string({ required_error: 'End time is required' }).trim().min(1).max(20),
  maxMarks: z.coerce.number().positive('Max marks must be positive'),
  roomNumber: emptyStringToNull(z.string().trim().max(30)),
});

export const createExamScheduleSchema = examScheduleBodySchema;
export const updateExamScheduleSchema = examScheduleBodySchema;

export const listExamResultsQuerySchema = z.object({
  examScheduleId: z.string().trim().optional(),
  studentId: z.string().trim().optional(),
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
});

export const bulkUpsertExamResultsSchema = z.object({
  examScheduleId: z.string({ required_error: 'Exam schedule ID is required' }).trim().min(1),
  results: z
    .array(
      z.object({
        studentId: z.string().trim().min(1),
        marksObtained: z.coerce.number().min(0, 'Marks cannot be negative'),
        remarks: emptyStringToNull(z.string().trim().max(250)),
      })
    )
    .min(1, 'At least one exam result is required'),
});

// Student Leaves
export const listAdminStudentLeavesQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  studentId: z.string().trim().optional(),
});

export const reviewStudentLeaveSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  adminRemarks: emptyStringToNull(z.string().trim().max(300)),
});

// Notifications
export const createNotificationSchema = z.object({
  title: z.string({ required_error: 'Title is required' }).trim().min(2).max(150),
  message: z.string({ required_error: 'Message is required' }).trim().min(3).max(2000),
  category: z
    .enum(['GENERAL', 'EXAM', 'MARKS', 'SCHOLARSHIP', 'FEE', 'EVENT'])
    .optional()
    .default('GENERAL'),
  targetRole: z.enum(['ADMIN', 'STAFF', 'STUDENT']).nullable().optional(),
  targetClass: emptyStringToNull(z.string().trim().max(30)),
  targetSubject: emptyStringToNull(z.string().trim().max(80)),
  isGlobal: z.boolean().optional().default(false),
  isPinned: z.boolean().optional().default(false),
});
