import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  listAdminLeavesController,
  reviewAdminLeaveController,
} from './leave.controller.js';
import {
  listAdminLeavesQuerySchema,
  reviewLeaveSchema,
} from './leave.schema.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/', validate(listAdminLeavesQuerySchema, 'query'), listAdminLeavesController);
router.patch(
  '/:id/review',
  validate(idParamSchema, 'params'),
  validate(reviewLeaveSchema),
  reviewAdminLeaveController
);

export default router;
