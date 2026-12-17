import { z } from 'zod';

const now = new Date();

export const attendanceReportQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).default(now.getUTCMonth() + 1),
  year: z.coerce.number().int().min(2000).max(2100).default(now.getUTCFullYear()),
  departmentId: z.string().trim().optional(),
});

export const payrollReportQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).default(now.getUTCMonth() + 1),
  year: z.coerce.number().int().min(2000).max(2100).default(now.getUTCFullYear()),
});

export const leavesReportQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(now.getUTCFullYear()),
});
