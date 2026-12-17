import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const updateStudentProfileSchema = z.object({
  phone: emptyStringToNull(z.string().trim().max(30)),
  address: emptyStringToNull(z.string().trim().max(300)),
  guardianPhone: emptyStringToNull(z.string().trim().max(30)),
});

export const studentAttendanceQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const applyStudentLeaveSchema = z.object({
  fromDate: z.coerce.date({ required_error: 'From date is required' }),
  toDate: z.coerce.date({ required_error: 'To date is required' }),
  reason: z
    .string({ required_error: 'Reason is required' })
    .trim()
    .min(5, 'Reason must be at least 5 characters')
    .max(500),
});

export const submitFeePaymentSchema = z.object({
  feeRecordId: z.string({ required_error: 'Fee record ID is required' }).trim().min(1),
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  paymentMethod: z
    .string({ required_error: 'Payment method is required' })
    .trim()
    .min(2)
    .max(50),
  transactionRef: emptyStringToNull(z.string().trim().max(100)),
});

export const createStudentSupportTicketSchema = z.object({
  subject: z
    .string({ required_error: 'Subject is required' })
    .trim()
    .min(3, 'Subject must be at least 3 characters')
    .max(150),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(2, 'Category is required')
    .max(60),
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(5, 'Message must be at least 5 characters')
    .max(2000),
});
