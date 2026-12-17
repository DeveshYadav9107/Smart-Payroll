import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const PAYROLL_STATUSES = ['DRAFT', 'GENERATED', 'PAID'];

const nonNegativeAmount = z.coerce
  .number({ invalid_type_error: 'Must be a valid number' })
  .min(0, 'Amount cannot be negative');

export const listPayrollQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  status: z.enum(PAYROLL_STATUSES).optional(),
  departmentId: z.string().trim().optional(),
  search: z.string().trim().max(100).optional(),
});

export const generatePayrollSchema = z.object({
  month: z.coerce.number({ required_error: 'Month is required' }).int().min(1).max(12),
  year: z.coerce.number({ required_error: 'Year is required' }).int().min(2000).max(2100),
  employeeId: emptyStringToNull(z.string().trim().min(1)),
});

export const updatePayrollSchema = z.object({
  allowances: nonNegativeAmount,
  pfDeduction: nonNegativeAmount,
  taxDeduction: nonNegativeAmount,
  otherDeductions: nonNegativeAmount,
});

export const updatePayrollStatusSchema = z.object({
  status: z.enum(PAYROLL_STATUSES, {
    required_error: 'Status is required',
  }),
});
