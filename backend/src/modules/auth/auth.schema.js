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

const strongNewPasswordRule = z
  .string({ required_error: 'New password is required' })
  .min(8, 'New password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'New password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'New password must contain at least one lowercase letter')
  .regex(/\d/, 'New password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'New password must contain at least one special character');

export const changePasswordSchema = z
  .object({
    oldPassword: z
      .string({ required_error: 'Old password is required' })
      .min(1, 'Old password is required'),
    newPassword: strongNewPasswordRule,
    confirmPassword: z
      .string({ required_error: 'Confirm password is required' })
      .min(1, 'Confirm password is required'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New password and confirm password do not match',
    path: ['confirmPassword'],
  })
  .refine((d) => d.newPassword !== d.oldPassword, {
    message: 'New password must be different from old password',
    path: ['newPassword'],
  });

export const refreshBodySchema = z
  .object({
    refreshToken: z.string().trim().min(1).optional(),
  })
  .optional()
  .default({});

export const registerDeviceTokenSchema = z.object({
  fcmToken: z
    .string({ required_error: 'Device token is required' })
    .trim()
    .min(10, 'Device token is too short')
    .max(512, 'Device token must not exceed 512 characters'),
  platform: z.enum(['android', 'ios'], {
    errorMap: () => ({ message: 'Platform must be android or ios' }),
  }),
});

export const deleteDeviceTokenSchema = z.object({
  fcmToken: z
    .string({ required_error: 'Device token is required' })
    .trim()
    .min(1, 'Device token is required')
    .max(512),
});
