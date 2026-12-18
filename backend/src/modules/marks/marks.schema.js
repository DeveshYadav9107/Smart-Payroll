import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const listTeacherAssignmentsQuerySchema = z.object({
  employeeId: z.string().trim().optional(),
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  subject: z.string().trim().max(80).optional(),
  academicYear: z.string().trim().max(20).optional(),
});

export const adminClassRosterQuerySchema = z.object({
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  academicYear: z.string().trim().max(20).optional(),
});

export const createTeacherAssignmentSchema = z.object({
  employeeId: z.string({ required_error: 'Teacher is required' }).trim().min(1),
  className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
  section: z.string({ required_error: 'Section is required' }).trim().min(1).max(20),
  subject: z.string({ required_error: 'Subject is required' }).trim().min(1).max(80),
  academicYear: z.string({ required_error: 'Academic year is required' }).trim().min(2).max(20),
});

export const staffMarksStudentsQuerySchema = z.object({
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
});

export const staffMarksSubjectsQuerySchema = z.object({
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  examName: z.string().trim().max(100).optional(),
});

export const createStaffSubjectExamSchema = z.object({
  examName: z.string({ required_error: 'Exam name is required' }).trim().min(2).max(120),
  className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
  section: z.string({ required_error: 'Section is required' }).trim().min(1).max(20),
  subject: z.string({ required_error: 'Subject is required' }).trim().min(1).max(80),
  examDate: z.coerce.date({ required_error: 'Exam date is required' }),
  maxMarks: z.coerce.number().positive('Max marks must be greater than zero').max(1000),
  startTime: emptyStringToNull(z.string().trim().max(20)),
  endTime: emptyStringToNull(z.string().trim().max(20)),
  roomNumber: emptyStringToNull(z.string().trim().max(30)),
});

export const updateStaffSubjectExamSchema = z.object({
  examName: z.string({ required_error: 'Exam name is required' }).trim().min(2).max(120),
  examDate: z.coerce.date({ required_error: 'Exam date is required' }),
  maxMarks: z.coerce.number().positive('Max marks must be greater than zero').max(1000),
  startTime: emptyStringToNull(z.string().trim().max(20)),
  endTime: emptyStringToNull(z.string().trim().max(20)),
  roomNumber: emptyStringToNull(z.string().trim().max(30)),
});

export const staffMarksEntriesQuerySchema = z.object({
  examScheduleId: z.string({ required_error: 'Exam schedule ID is required' }).trim().min(1),
});

export const bulkStaffMarksEntrySchema = z.object({
  examScheduleId: z.string({ required_error: 'Exam schedule ID is required' }).trim().min(1),
  entries: z
    .array(
      z.object({
        studentId: z.string().trim().min(1),
        marksObtained: z.coerce.number().min(0, 'Marks cannot be negative'),
        remarks: emptyStringToNull(z.string().trim().max(250)),
      })
    )
    .min(1, 'Provide at least one student mark entry'),
});
