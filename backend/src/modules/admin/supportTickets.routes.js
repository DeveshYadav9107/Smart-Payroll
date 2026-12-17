import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  listAdminSupportTicketsController,
  updateAdminSupportTicketController,
} from './supportTickets.controller.js';
import {
  listAdminSupportTicketsQuerySchema,
  updateAdminSupportTicketSchema,
} from './supportTickets.schema.js';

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

export default router;
