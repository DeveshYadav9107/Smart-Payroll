import { z } from 'zod';

export const listStaffCredentialsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  isVerified: z.enum(['true', 'false']).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

export const resetStaffPasswordSchema = z.object({
  newPassword: z
    .string({ required_error: 'New password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters')
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[a-z]/, 'Password must include at least one lowercase letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
  notifyByEmail: z.boolean().optional().default(true),
});

export const updateStaffIdSchema = z.object({
  staffId: z
    .string({ required_error: 'Staff ID is required' })
    .trim()
    .min(2, 'Staff ID must be at least 2 characters')
    .max(40, 'Staff ID must not exceed 40 characters'),
});
