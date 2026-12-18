import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  getAdminTicketMessagesController,
  listAdminSupportTicketsController,
  postAdminTicketMessageController,
  updateAdminSupportTicketController,
} from './supportTickets.controller.js';
import {
  listAdminSupportTicketsQuerySchema,
  updateAdminSupportTicketSchema,
} from './supportTickets.schema.js';
import { ticketMessageBodySchema } from '../../utils/supportChat.js';

const router = Router();

router.get(
  '/',
  validate(listAdminSupportTicketsQuerySchema, 'query'),
  listAdminSupportTicketsController
);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateAdminSupportTicketSchema),
  updateAdminSupportTicketController
);
router.get(
  '/:id/messages',
  validate(idParamSchema, 'params'),
  getAdminTicketMessagesController
);
router.post(
  '/:id/messages',
  validate(idParamSchema, 'params'),
  validate(ticketMessageBodySchema),
  postAdminTicketMessageController
);

export default router;
