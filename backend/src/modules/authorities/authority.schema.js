import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

const authorityBody = z.object({
  name: z.string({ required_error: 'Name is required' }).trim().min(2).max(120),
  roleBadge: z.string({ required_error: 'Role badge is required' }).trim().min(2).max(60),
  designation: z.string({ required_error: 'Designation is required' }).trim().min(2).max(150),
  department: emptyStringToNull(z.string().trim().max(150)),
  email: emptyStringToNull(z.string().trim().email('Invalid email address').max(120)),
  phone: emptyStringToNull(z.string().trim().max(40)),
  officeHours: emptyStringToNull(z.string().trim().max(100)),
  displayOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const createAuthoritySchema = authorityBody;
export const updateAuthoritySchema = authorityBody;
