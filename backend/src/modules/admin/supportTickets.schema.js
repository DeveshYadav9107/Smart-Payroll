import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export const listAdminSupportTicketsQuerySchema = z.object({
  status: z.enum(TICKET_STATUSES).optional(),
  raisedByRole: z.enum(['STAFF', 'STUDENT']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateAdminSupportTicketSchema = z.object({
  status: z.enum(TICKET_STATUSES, {
    required_error: 'Ticket status is required',
  }),
  adminReply: emptyStringToNull(z.string().trim().max(2000)),
});
