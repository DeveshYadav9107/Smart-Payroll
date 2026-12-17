import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().trim().min(1, 'Valid record ID is required'),
});

/**
 * Converts empty strings to null for optional string fields so unique nullable
 * DB columns and email/URL checks behave cleanly on form submits.
 */
export function emptyStringToNull(schema) {
  return z.preprocess((val) => {
    if (typeof val === 'string' && val.trim() === '') {
      return null;
    }
    return val;
  }, schema.nullable().optional());
}
