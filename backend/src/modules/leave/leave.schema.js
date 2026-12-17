import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const listAdminLeavesQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  employeeId: z.string().trim().optional(),
  departmentId: z.string().trim().optional(),
});

export const reviewLeaveSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED'], {
    required_error: 'Review status must be APPROVED or REJECTED',
  }),
  adminRemarks: emptyStringToNull(z.string().trim().max(300)),
});
