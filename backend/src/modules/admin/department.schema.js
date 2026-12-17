import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const listDepartmentsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

const departmentBodySchema = z.object({
  name: z
    .string({ required_error: 'Department name is required' })
    .trim()
    .min(2, 'Department name must be at least 2 characters')
    .max(100),
  code: z
    .string({ required_error: 'Department code is required' })
    .trim()
    .min(2, 'Department code must be at least 2 characters')
    .max(20)
    .transform((v) => v.toUpperCase()),
  headName: emptyStringToNull(z.string().trim().max(100)),
  description: emptyStringToNull(z.string().trim().max(300)),
  isActive: z.boolean().optional().default(true),
});

export const createDepartmentSchema = departmentBodySchema;
export const updateDepartmentSchema = departmentBodySchema;
