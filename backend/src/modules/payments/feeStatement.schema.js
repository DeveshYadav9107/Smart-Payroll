import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const listAdminFeeStatementsQuerySchema = z.object({
  studentId: z.string().trim().optional(),
  academicYear: z.string().trim().max(30).optional(),
  search: z.string().trim().max(100).optional(),
});

export const generateFeeStatementSchema = z.object({
  studentId: z.string({ required_error: 'Student is required' }).trim().min(1),
  academicYear: z.string({ required_error: 'Academic year is required' }).trim().min(2).max(30),
  title: emptyStringToNull(z.string().trim().max(150)),
  remarks: emptyStringToNull(z.string().trim().max(500)),
});
