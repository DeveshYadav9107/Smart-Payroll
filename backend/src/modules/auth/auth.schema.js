import { z } from 'zod';

const passwordRule = z
  .string({ required_error: 'Password is required' })
  .min(6, 'Password must be at least 6 characters')
  .max(128, 'Password must not exceed 128 characters');

const otpRule = z
  .string({ required_error: 'OTP is required' })
  .trim()
  .regex(/^\d{6}$/, 'OTP must be a 6-digit code');

function normalizeIdentifierInput(input) {
  if (!input || typeof input !== 'object') {
    return input;
  }
  const identifier = input.identifier ?? input.email ?? input.staffId ?? input.rollNumber;
  return {
    identifier,
    password: input.password,
  };
}

export const unifiedLoginSchema = z.object({
  identifier: z
    .string({ required_error: 'User ID is required' })
    .trim()
    .min(1, 'User ID is required'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

export const adminLoginSchema = z.object({
  email: z.string({ required_error: 'Email is required' }).trim().email('Invalid email address').toLowerCase(),
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
});

export const staffRegisterSchema = z.object({
  firstName: z.string({ required_error: 'First name is required' }).trim().min(1, 'First name is required').max(80),
  lastName: z.string({ required_error: 'Last name is required' }).trim().min(1, 'Last name is required').max(80),
  email: z.string({ required_error: 'Email is required' }).trim().email('Invalid email address').toLowerCase(),
  phone: z.string().trim().max(20).optional(),
  staffId: z.string().trim().min(2).max(40).optional(),
  employeeRole: z
    .enum(['TEACHER', 'ACCOUNTANT', 'LIBRARIAN', 'CLERK', 'SUPPORT_STAFF', 'OTHER'])
    .optional()
    .default('TEACHER'),
  designation: z.string().trim().max(80).optional(),
  password: passwordRule,
});

export const verifyStaffOtpSchema = z.object({
  email: z.string({ required_error: 'Email is required' }).trim().email('Invalid email address').toLowerCase(),
  otp: otpRule,
});

export const identifierLoginSchema = z.preprocess(
  normalizeIdentifierInput,
  z.object({
    identifier: z.string({ required_error: 'Identifier is required' }).trim().min(1, 'Identifier is required'),
    password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
  })
);

export const forgotPasswordSchema = z.object({
  identifier: z.string({ required_error: 'Identifier is required' }).trim().min(1, 'Identifier is required'),
  role: z.enum(['STAFF', 'STUDENT'], {
    errorMap: () => ({ message: 'Role must be STAFF or STUDENT' }),
  }),
});

export const resetPasswordSchema = z.object({
  identifier: z.string({ required_error: 'Identifier is required' }).trim().min(1, 'Identifier is required'),
  role: z.enum(['STAFF', 'STUDENT'], {
    errorMap: () => ({ message: 'Role must be STAFF or STUDENT' }),
  }),
  otp: otpRule,
  newPassword: passwordRule,
});

export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ required_error: 'Current password is required' })
    .min(1, 'Current password is required'),
  newPassword: passwordRule,
});

export const refreshBodySchema = z
  .object({
    refreshToken: z.string().trim().min(1).optional(),
  })
  .optional()
  .default({});
