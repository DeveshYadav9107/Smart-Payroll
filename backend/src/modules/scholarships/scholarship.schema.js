import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

const optionalDate = z.preprocess((v) => {
  if (v === '' || v === null || v === undefined) return null;
  return v;
}, z.coerce.date().nullable().optional());

const optionalFloat = z.preprocess((v) => {
  if (v === '' || v === null || v === undefined) return null;
  return v;
}, z.coerce.number().min(0).nullable().optional());

export const createScholarshipSchemeSchema = z
  .object({
    title: z.string({ required_error: 'Title is required' }).trim().min(2).max(150),
    code: z.string({ required_error: 'Code is required' }).trim().min(2).max(40),
    description: emptyStringToNull(z.string().trim().max(1000)),
    testDate: optionalDate,
    registrationDeadline: optionalDate,
    discountType: z.enum(['PERCENTAGE', 'FIXED']).default('PERCENTAGE'),
    maxDiscountValue: z.coerce.number().positive('Discount value must be greater than zero'),
    eligibilityCriteria: emptyStringToNull(z.string().trim().max(500)),
    applicableFeeCategory: z.enum(['ALL', 'TUITION', 'TRANSPORT']).default('ALL'),
    isActive: z.boolean().optional().default(true),
  })
  .refine(
    (d) => (d.discountType === 'PERCENTAGE' ? d.maxDiscountValue <= 100 : true),
    {
      message: 'Percentage discount cannot exceed 100%.',
      path: ['maxDiscountValue'],
    }
  );

export const updateScholarshipSchemeSchema = createScholarshipSchemeSchema;

export const listAwardsQuerySchema = z.object({
  schemeId: z.string().trim().optional(),
  applicationStatus: z.enum(['APPLIED', 'TEST_COMPLETED', 'AWARDED', 'REJECTED']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const directAwardScholarshipSchema = z
  .object({
    studentId: z.string({ required_error: 'Student is required' }).trim().min(1),
    schemeId: z.string({ required_error: 'Scheme is required' }).trim().min(1),
    discountType: z.enum(['PERCENTAGE', 'FIXED']).default('PERCENTAGE'),
    discountValue: z.coerce.number().positive('Concession value must be greater than zero'),
    testScore: optionalFloat,
    maxScore: optionalFloat,
    remarks: emptyStringToNull(z.string().trim().max(500)),
  })
  .refine(
    (d) => (d.discountType === 'PERCENTAGE' ? d.discountValue <= 100 : true),
    {
      message: 'Percentage concession cannot exceed 100%.',
      path: ['discountValue'],
    }
  );

export const reviewScholarshipAwardSchema = z
  .object({
    applicationStatus: z.enum(['APPLIED', 'TEST_COMPLETED', 'AWARDED', 'REJECTED']),
    testScore: optionalFloat,
    maxScore: optionalFloat,
    discountType: z.enum(['PERCENTAGE', 'FIXED']).optional(),
    discountValue: z.coerce.number().min(0).optional(),
    remarks: emptyStringToNull(z.string().trim().max(500)),
  })
  .refine(
    (d) =>
      d.discountType === 'PERCENTAGE' && d.discountValue !== undefined
        ? d.discountValue <= 100
        : true,
    {
      message: 'Percentage concession cannot exceed 100%.',
      path: ['discountValue'],
    }
  );

export const studentApplyScholarshipSchema = z.object({
  schemeId: z.string({ required_error: 'Scholarship scheme is required' }).trim().min(1),
});
