import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const upsertSchoolProfileSchema = z.object({
  schoolName: z
    .string({ required_error: 'School name is required' })
    .trim()
    .min(2, 'School name must be at least 2 characters')
    .max(150),
  schoolCode: emptyStringToNull(z.string().trim().max(40)),
  address: emptyStringToNull(z.string().trim().max(300)),
  city: emptyStringToNull(z.string().trim().max(80)),
  state: emptyStringToNull(z.string().trim().max(80)),
  pincode: emptyStringToNull(z.string().trim().max(20)),
  phone: emptyStringToNull(z.string().trim().max(30)),
  email: emptyStringToNull(z.string().trim().email('Invalid email address').toLowerCase()),
  website: emptyStringToNull(z.string().trim().url('Website must be a valid URL (include https://)')),
  principalName: emptyStringToNull(z.string().trim().max(120)),
  academicYear: z
    .string({ required_error: 'Academic year is required' })
    .trim()
    .min(4, 'Academic year is required')
    .max(30),
});
