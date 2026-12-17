import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

const baseSeriesSchema = z.object({
  moduleName: z
    .string({ required_error: 'Module name is required' })
    .trim()
    .min(2, 'Module name must be at least 2 characters')
    .max(40)
    .transform((v) => v.toUpperCase()),
  prefix: z
    .string({ required_error: 'Prefix is required' })
    .trim()
    .min(1, 'Prefix is required')
    .max(20),
  currentNumber: z.coerce
    .number({ invalid_type_error: 'Current number must be a number' })
    .int('Current number must be an integer')
    .min(0, 'Current number cannot be negative')
    .default(0),
  paddingLength: z.coerce
    .number({ invalid_type_error: 'Padding length must be a number' })
    .int('Padding length must be an integer')
    .min(1, 'Padding length must be at least 1')
    .max(10, 'Padding length cannot exceed 10')
    .default(4),
  suffix: emptyStringToNull(z.string().trim().max(20)),
  isActive: z.boolean().optional().default(true),
});

export const createNumberSeriesSchema = baseSeriesSchema;
export const updateNumberSeriesSchema = baseSeriesSchema;
