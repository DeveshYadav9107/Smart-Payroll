import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createStaffAnnouncementController,
  deleteStaffAnnouncementController,
  listStaffAnnouncementsController,
} from './announcement.controller.js';
import { createStaffAnnouncementSchema } from './announcement.schema.js';

export const staffAnnouncementsRouter = Router();

staffAnnouncementsRouter.get('/', listStaffAnnouncementsController);
staffAnnouncementsRouter.post(
  '/',
  validate(createStaffAnnouncementSchema),
  createStaffAnnouncementController
);
staffAnnouncementsRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  deleteStaffAnnouncementController
);
