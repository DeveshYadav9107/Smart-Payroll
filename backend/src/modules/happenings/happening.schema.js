import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const HAPPENING_CATEGORIES = [
  'ACHIEVEMENT',
  'EVENT',
  'NEWS',
  'SPORTS',
  'ACADEMIC',
];

export const createHappeningSchema = z.object({
  title: z.string({ required_error: 'Title is required' }).trim().min(2).max(180),
  description: z.string({ required_error: 'Description is required' }).trim().min(3).max(4000),
  category: z.enum(HAPPENING_CATEGORIES).optional().default('ACHIEVEMENT'),
  externalMediaUrl: emptyStringToNull(
    z.string().trim().url('External media URL must be a valid URL').max(500)
  ),
  eventDate: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : v),
    z.coerce.date().optional()
  ),
  isPublished: z.preprocess(
    (v) => (v === 'false' ? false : v === 'true' ? true : v),
    z.boolean().optional().default(true)
  ),
});

export const updateHappeningSchema = createHappeningSchema;
