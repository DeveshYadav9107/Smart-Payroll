import { z } from 'zod';

export const ANNOUNCEMENT_CATEGORIES = [
  'GENERAL',
  'EXAM',
  'MARKS',
  'SCHOLARSHIP',
  'FEE',
  'EVENT',
];

export const createStaffAnnouncementSchema = z.object({
  title: z.string({ required_error: 'Title is required' }).trim().min(2).max(150),
  message: z.string({ required_error: 'Message is required' }).trim().min(3).max(2000),
  className: z.string({ required_error: 'Class is required' }).trim().min(1).max(30),
  section: z.string({ required_error: 'Section is required' }).trim().min(1).max(20),
  subject: z.string({ required_error: 'Subject is required' }).trim().min(1).max(80),
  category: z.enum(ANNOUNCEMENT_CATEGORIES).optional().default('GENERAL'),
  isPinned: z.boolean().optional().default(false),
});
