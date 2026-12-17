import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createHolidayController,
  deleteHolidayController,
  listHolidaysController,
  updateHolidayController,
} from './holiday.controller.js';
import {
  createHolidaySchema,
  listHolidaysQuerySchema,
  updateHolidaySchema,
} from './holiday.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listHolidaysQuerySchema, 'query'), listHolidaysController);

router.post(
  '/',
  authorizeRoles('ADMIN'),
  validate(createHolidaySchema),
  createHolidayController
);
router.put(
  '/:id',
  authorizeRoles('ADMIN'),
  validate(idParamSchema, 'params'),
  validate(updateHolidaySchema),
  updateHolidayController
);
router.delete(
  '/:id',
  authorizeRoles('ADMIN'),
  validate(idParamSchema, 'params'),
  deleteHolidayController
);

export default router;
