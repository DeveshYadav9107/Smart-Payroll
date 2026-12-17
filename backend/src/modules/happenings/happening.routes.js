import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { uploadHappeningMediaMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createHappeningController,
  deleteHappeningController,
  listAdminHappeningsController,
  listPublicHappeningsController,
  updateHappeningController,
} from './happening.controller.js';
import { createHappeningSchema, updateHappeningSchema } from './happening.schema.js';

export const adminHappeningsRouter = Router();

adminHappeningsRouter.get('/', listAdminHappeningsController);
adminHappeningsRouter.post(
  '/',
  uploadHappeningMediaMemory.single('media'),
  validate(createHappeningSchema),
  createHappeningController
);
adminHappeningsRouter.put(
  '/:id',
  validate(idParamSchema, 'params'),
  uploadHappeningMediaMemory.single('media'),
  validate(updateHappeningSchema),
  updateHappeningController
);
adminHappeningsRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  deleteHappeningController
);

export const sharedHappeningsRouter = Router();

sharedHappeningsRouter.get(
  '/',
  authenticate,
  authorizeRoles('ADMIN', 'STAFF', 'STUDENT'),
  listPublicHappeningsController
);
