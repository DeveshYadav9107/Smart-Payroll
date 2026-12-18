import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const upsertPaymentConfigSchema = z.object({
  gatewayName: z
    .string({ required_error: 'Gateway name is required' })
    .trim()
    .min(2)
    .max(100),
  upiId: emptyStringToNull(z.string().trim().max(100)),
  accountHolderName: emptyStringToNull(z.string().trim().max(120)),
  bankName: emptyStringToNull(z.string().trim().max(120)),
  accountNumber: emptyStringToNull(z.string().trim().max(50)),
  ifscCode: emptyStringToNull(
    z
      .string()
      .trim()
      .max(20)
      .transform((v) => v.toUpperCase())
  ),
  instructions: emptyStringToNull(z.string().trim().max(1000)),
  isActive: z.boolean().optional().default(true),
});

export const FEE_CATEGORIES = ['TUITION', 'TRANSPORT', 'FACILITY', 'OTHER'];

export const listAdminFeeRecordsQuerySchema = z.object({
  studentId: z.string().trim().optional(),
  className: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  academicYear: z.string().trim().max(30).optional(),
  feeCategory: z.enum(FEE_CATEGORIES).optional(),
  status: z.enum(['PENDING', 'PARTIAL', 'PAID', 'UNDER_REVIEW']).optional(),
});

export const createFeeRecordSchema = z
  .object({
    studentId: emptyStringToNull(z.string().trim().min(1)),
    className: emptyStringToNull(z.string().trim().min(1).max(30)),
    section: emptyStringToNull(z.string().trim().max(20)),
    feeTitle: z.string({ required_error: 'Fee title is required' }).trim().min(2).max(120),
    feeCategory: z.enum(FEE_CATEGORIES).optional().default('TUITION'),
    academicYear: z
      .string({ required_error: 'Academic year is required' })
      .trim()
      .min(4)
      .max(30),
    dueDate: z.coerce.date({ required_error: 'Due date is required' }),
    totalAmount: z.coerce.number().positive('Total amount must be greater than zero'),
  })
  .refine((d) => Boolean(d.studentId || d.className), {
    message: 'Select either a student or a class to assign fees.',
    path: ['studentId'],
  });

export const updateFeeRecordSchema = z.object({
  feeTitle: z.string({ required_error: 'Fee title is required' }).trim().min(2).max(120),
  feeCategory: z.enum(FEE_CATEGORIES).optional().default('TUITION'),
  academicYear: z
    .string({ required_error: 'Academic year is required' })
    .trim()
    .min(4)
    .max(30),
  dueDate: z.coerce.date({ required_error: 'Due date is required' }),
  totalAmount: z.coerce.number().positive('Total amount must be greater than zero'),
});

export const listAdminFeePaymentsQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  studentId: z.string().trim().optional(),
});

export const verifyFeePaymentSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED'], {
    required_error: 'Verification status must be APPROVED or REJECTED',
  }),
});

export const OFFLINE_PAYMENT_METHODS = [
  'CASH',
  'CHEQUE',
  'BANK_TRANSFER',
  'UPI_OFFLINE',
  'OTHER',
];

export const offlinePaymentSchema = z.object({
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  paymentMethod: z.enum(OFFLINE_PAYMENT_METHODS, {
    required_error: 'Payment method is required',
  }),
  transactionRef: emptyStringToNull(z.string().trim().max(100)),
  paidAt: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : v),
    z.coerce.date().optional()
  ),
  remarks: emptyStringToNull(z.string().trim().max(250)),
});
