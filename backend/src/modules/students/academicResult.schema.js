import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const RESULT_STATUSES = ['PASSED', 'PROMOTED', 'DETAINED', 'IN_PROGRESS'];

export const listAcademicResultsQuerySchema = z.object({
  studentId: z.string().trim().optional(),
  academicYear: z.string().trim().max(30).optional(),
});

const academicResultBody = z
  .object({
    studentId: z.string({ required_error: 'Student is required' }).trim().min(1),
    academicYear: z
      .string({ required_error: 'Academic year is required' })
      .trim()
      .min(2)
      .max(30),
    className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
    section: emptyStringToNull(z.string().trim().max(20)),
    totalMarksObtained: z.coerce.number().min(0, 'Marks obtained cannot be negative'),
    totalMaxMarks: z.coerce.number().positive('Max marks must be greater than zero'),
    resultStatus: z.enum(RESULT_STATUSES).optional().default('PASSED'),
    remarks: emptyStringToNull(z.string().trim().max(500)),
  })
  .refine((d) => d.totalMarksObtained <= d.totalMaxMarks, {
    message: 'Marks obtained cannot exceed total maximum marks.',
    path: ['totalMarksObtained'],
  });

export const createAcademicResultSchema = academicResultBody;

export const updateAcademicResultSchema = z
  .object({
    academicYear: z
      .string({ required_error: 'Academic year is required' })
      .trim()
      .min(2)
      .max(30),
    className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
    section: emptyStringToNull(z.string().trim().max(20)),
    totalMarksObtained: z.coerce.number().min(0, 'Marks obtained cannot be negative'),
    totalMaxMarks: z.coerce.number().positive('Max marks must be greater than zero'),
    resultStatus: z.enum(RESULT_STATUSES).optional().default('PASSED'),
    remarks: emptyStringToNull(z.string().trim().max(500)),
  })
  .refine((d) => d.totalMarksObtained <= d.totalMaxMarks, {
    message: 'Marks obtained cannot exceed total maximum marks.',
    path: ['totalMarksObtained'],
  });
