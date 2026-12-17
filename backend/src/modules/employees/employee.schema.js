import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const EMPLOYEE_ROLES = [
  'TEACHER',
  'ACCOUNTANT',
  'LIBRARIAN',
  'CLERK',
  'SUPPORT_STAFF',
  'OTHER',
];

const optionalDateSchema = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return null;
  return val;
}, z.coerce.date().nullable().optional());

const nonNegativeAmount = z.coerce
  .number({ invalid_type_error: 'Must be a valid number' })
  .min(0, 'Amount cannot be negative');

export const listEmployeesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  departmentId: z.string().trim().optional(),
  employeeRole: z.enum(EMPLOYEE_ROLES).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

const baseEmployeeFields = {
  staffId: emptyStringToNull(z.string().trim().min(2).max(40)),
  firstName: z
    .string({ required_error: 'First name is required' })
    .trim()
    .min(1, 'First name is required')
    .max(80),
  lastName: z
    .string({ required_error: 'Last name is required' })
    .trim()
    .min(1, 'Last name is required')
    .max(80),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Invalid email address')
    .toLowerCase(),
  phone: emptyStringToNull(z.string().trim().max(30)),
  employeeRole: z.enum(EMPLOYEE_ROLES).default('TEACHER'),
  departmentId: z
    .string({ required_error: 'Department is required' })
    .trim()
    .min(1, 'Department is required'),
  designation: emptyStringToNull(z.string().trim().max(100)),
  dateOfJoining: z.coerce.date({ required_error: 'Date of joining is required' }),
  gender: emptyStringToNull(z.string().trim().max(30)),
  dateOfBirth: optionalDateSchema,
  address: emptyStringToNull(z.string().trim().max(300)),
  emergencyContact: emptyStringToNull(z.string().trim().max(50)),
  bankName: emptyStringToNull(z.string().trim().max(100)),
  bankAccountNo: emptyStringToNull(z.string().trim().max(50)),
  ifscCode: emptyStringToNull(
    z
      .string()
      .trim()
      .max(20)
      .transform((v) => v.toUpperCase())
  ),
  panNumber: emptyStringToNull(
    z
      .string()
      .trim()
      .max(20)
      .transform((v) => v.toUpperCase())
  ),
  baseSalary: nonNegativeAmount,
  hra: nonNegativeAmount.default(0),
  allowances: nonNegativeAmount.default(0),
  pfDeduction: nonNegativeAmount.default(0),
  taxDeduction: nonNegativeAmount.default(0),
};

export const createEmployeeSchema = z.object({
  ...baseEmployeeFields,
  password: z
    .string({ required_error: 'Initial password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(128),
});

export const updateEmployeeSchema = z.object({
  ...baseEmployeeFields,
});

export const toggleEmployeeStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive boolean is required' }),
});
