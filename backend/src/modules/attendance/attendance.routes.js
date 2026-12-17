import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  listAdminAttendanceController,
  listAllCorrectionsController,
  markEmployeeAttendanceController,
  reviewAttendanceCorrectionController,
  runSchedulerController,
} from './attendance.controller.js';
import {
  listAdminAttendanceQuerySchema,
  listCorrectionsQuerySchema,
  markAttendanceSchema,
  reviewCorrectionSchema,
  runSchedulerSchema,
} from './attendance.schema.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/', validate(listAdminAttendanceQuerySchema, 'query'), listAdminAttendanceController);
router.post('/mark', validate(markAttendanceSchema), markEmployeeAttendanceController);
router.get(
  '/corrections',
  validate(listCorrectionsQuerySchema, 'query'),
  listAllCorrectionsController
);
router.patch(
  '/corrections/:id/review',
  validate(idParamSchema, 'params'),
  validate(reviewCorrectionSchema),
  reviewAttendanceCorrectionController
);
router.post('/run-scheduler', validate(runSchedulerSchema), runSchedulerController);

export default router;
