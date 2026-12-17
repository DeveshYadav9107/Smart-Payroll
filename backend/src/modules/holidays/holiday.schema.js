import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const listHolidaysQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  type: z.string().trim().max(50).optional(),
});

const holidayBodySchema = z.object({
  title: z
    .string({ required_error: 'Holiday title is required' })
    .trim()
    .min(2, 'Holiday title must be at least 2 characters')
    .max(120),
  date: z.coerce.date({ required_error: 'Holiday date is required' }),
  type: z
    .string({ required_error: 'Holiday type is required' })
    .trim()
    .min(2, 'Holiday type is required')
    .max(50),
  description: emptyStringToNull(z.string().trim().max(300)),
  isOptional: z.boolean().optional().default(false),
});

export const createHolidaySchema = holidayBodySchema;
export const updateHolidaySchema = holidayBodySchema;
