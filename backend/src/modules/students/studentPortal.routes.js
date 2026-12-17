import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { uploadMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  applyStudentLeaveController,
  cancelStudentLeaveController,
  createStudentSupportTicketController,
  getStudentAttendanceController,
  studentDashboardController,
  getStudentExamsController,
  getStudentFeeReceiptController,
  getStudentPaymentConfigController,
  getStudentProfileController,
  getStudentTimetableController,
  listStudentFeesController,
  listStudentLeavesController,
  listStudentNotificationsController,
  listStudentSupportTicketsController,
  submitStudentFeePaymentController,
  updateStudentProfileController,
} from './studentPortal.controller.js';
import {
  applyStudentLeaveSchema,
  createStudentSupportTicketSchema,
  studentAttendanceQuerySchema,
  submitFeePaymentSchema,
  updateStudentProfileSchema,
} from './studentPortal.schema.js';

const router = Router();

router.use(authenticate, authorizeRoles('STUDENT'));

router.get('/dashboard', studentDashboardController);
router.get('/profile', getStudentProfileController);
router.put('/profile', validate(updateStudentProfileSchema), updateStudentProfileController);

router.get(
  '/attendance',
  validate(studentAttendanceQuerySchema, 'query'),
  getStudentAttendanceController
);
router.get('/timetable', getStudentTimetableController);
router.get('/exams', getStudentExamsController);

router.get('/leaves', listStudentLeavesController);
router.post('/leaves', validate(applyStudentLeaveSchema), applyStudentLeaveController);
router.delete('/leaves/:id', validate(idParamSchema, 'params'), cancelStudentLeaveController);

router.get('/notifications', listStudentNotificationsController);

router.get('/fees', listStudentFeesController);
router.get('/fees/payment-config', getStudentPaymentConfigController);
router.post(
  '/fees/pay',
  uploadMemory.single('proof'),
  validate(submitFeePaymentSchema),
  submitStudentFeePaymentController
);
router.get(
  '/fees/payments/:id/receipt',
  validate(idParamSchema, 'params'),
  getStudentFeeReceiptController
);

router.get('/support-tickets', listStudentSupportTicketsController);
router.post(
  '/support-tickets',
  validate(createStudentSupportTicketSchema),
  createStudentSupportTicketController
);

export default router;
