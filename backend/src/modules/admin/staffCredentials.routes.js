import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  listStaffCredentialsController,
  resetStaffPasswordController,
  updateStaffIdController,
  verifyStaffAccountController,
} from './staffCredentials.controller.js';
import {
  listStaffCredentialsQuerySchema,
  resetStaffPasswordSchema,
  updateStaffIdSchema,
} from './staffCredentials.schema.js';

const router = Router();

router.get(
  '/',
  validate(listStaffCredentialsQuerySchema, 'query'),
  listStaffCredentialsController
);
router.patch(
  '/:id/reset-password',
  validate(idParamSchema, 'params'),
  validate(resetStaffPasswordSchema),
  resetStaffPasswordController
);
router.patch(
  '/:id/staff-id',
  validate(idParamSchema, 'params'),
  validate(updateStaffIdSchema),
  updateStaffIdController
);
router.patch(
  '/:id/verify',
  validate(idParamSchema, 'params'),
  verifyStaffAccountController
);

export default router;
