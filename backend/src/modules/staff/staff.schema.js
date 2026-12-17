import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

const optionalDateSchema = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return null;
  return val;
}, z.coerce.date().nullable().optional());

export const updateStaffProfileSchema = z.object({
  phone: emptyStringToNull(z.string().trim().max(30)),
  address: emptyStringToNull(z.string().trim().max(300)),
  emergencyContact: emptyStringToNull(z.string().trim().max(50)),
  gender: emptyStringToNull(z.string().trim().max(30)),
  dateOfBirth: optionalDateSchema,
});

export const punchInOutSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  remarks: emptyStringToNull(z.string().trim().max(250)),
});

export const attendanceHistoryQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const createCorrectionSchema = z
  .object({
    attendanceDate: z.coerce.date({ required_error: 'Attendance date is required' }),
    requestedPunchIn: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? null : v),
      z.coerce.date().nullable().optional()
    ),
    requestedPunchOut: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? null : v),
      z.coerce.date().nullable().optional()
    ),
    reason: z
      .string({ required_error: 'Reason is required' })
      .trim()
      .min(5, 'Reason must be at least 5 characters')
      .max(500),
  })
  .refine(
    (data) => Boolean(data.requestedPunchIn || data.requestedPunchOut),
    {
      message: 'Provide at least requested punch-in or punch-out time',
      path: ['requestedPunchIn'],
    }
  );

export const applyLeaveSchema = z.object({
  leaveType: z
    .string({ required_error: 'Leave type is required' })
    .trim()
    .min(2, 'Leave type is required')
    .max(50),
  fromDate: z.coerce.date({ required_error: 'From date is required' }),
  toDate: z.coerce.date({ required_error: 'To date is required' }),
  reason: z
    .string({ required_error: 'Reason is required' })
    .trim()
    .min(5, 'Reason must be at least 5 characters')
    .max(500),
});

export const payslipsQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const uploadDocumentSchema = z.object({
  title: z
    .string({ required_error: 'Document title is required' })
    .trim()
    .min(2, 'Document title must be at least 2 characters')
    .max(120),
  documentType: z
    .string({ required_error: 'Document type is required' })
    .trim()
    .min(2, 'Document type is required')
    .max(60),
});

export const createSupportTicketSchema = z.object({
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
