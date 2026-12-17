import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  listAdminSupportTickets,
  updateAdminSupportTicket,
} from './supportTickets.service.js';

export const listAdminSupportTicketsController = asyncHandler(async (req, res) => {
  const tickets = await listAdminSupportTickets(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Support tickets fetched.',
    data: { tickets },
  });
});

export const updateAdminSupportTicketController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const ticket = await updateAdminSupportTicket(id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Support ticket updated.',
    data: { ticket },
  });
});
