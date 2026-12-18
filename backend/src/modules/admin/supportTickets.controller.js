import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  listAdminSupportTickets,
  updateAdminSupportTicket,
} from './supportTickets.service.js';
import {
  getSupportTicketMessages,
  postSupportTicketMessage,
} from '../../utils/supportChat.js';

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
  const ticket = await updateAdminSupportTicket(id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Support ticket updated.',
    data: { ticket },
  });
});

export const getAdminTicketMessagesController = asyncHandler(async (req, res) => {
  const data = await getSupportTicketMessages({
    ticketId: req.validated.params.id,
    requesterId: req.user.id,
    requesterRole: 'ADMIN',
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Ticket conversation fetched.',
    data,
  });
});

export const postAdminTicketMessageController = asyncHandler(async (req, res) => {
  const data = await postSupportTicketMessage({
    ticketId: req.validated.params.id,
    senderId: req.user.id,
    senderRole: 'ADMIN',
    message: req.body.message,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Reply sent.',
    data,
  });
});
