import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { uploadMemory, uploadStudentPhotoMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  applyStudentLeaveController,
  cancelStudentLeaveController,
  createStudentSupportTicketController,
  getStudentAttendanceController,
  studentDashboardController,
  getStudentDirectoryController,
  getStudentExamsController,
  getStudentFeeReceiptController,
  getStudentPaymentConfigController,
  getStudentProfileController,
  getStudentSingleFeeStatementPdfController,
  getStudentTicketMessagesController,
  getStudentTimetableController,
  listStudentFeesController,
  listStudentLeavesController,
  listStudentNotificationsController,
  listStudentSupportTicketsController,
  postStudentTicketMessageController,
  submitStudentFeePaymentController,
  updateStudentProfileController,
  uploadOwnStudentPhotoController,
} from './studentPortal.controller.js';
import { ticketMessageBodySchema } from '../../utils/supportChat.js';
import { getStudentResultsController } from './academicResult.controller.js';
import { studentFeeStatementsRouter } from '../payments/feeStatement.routes.js';
import {
  applyStudentLeaveSchema,
  createStudentSupportTicketSchema,
  studentAttendanceQuerySchema,
  submitFeePaymentSchema,
  updateStudentProfileSchema,
} from './studentPortal.schema.js';
import { studentTransportRouter } from '../transport/transport.routes.js';
import { studentScholarshipRouter } from '../scholarships/scholarship.routes.js';
import { studentMarksRouter } from '../marks/marks.routes.js';

const router = Router();

router.use(authenticate, authorizeRoles('STUDENT'));

router.get('/dashboard', studentDashboardController);
router.get('/profile', getStudentProfileController);
router.put('/profile', validate(updateStudentProfileSchema), updateStudentProfileController);
router.post(
  '/profile/photo',
  uploadStudentPhotoMemory.single('photo'),
  uploadOwnStudentPhotoController
);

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
router.get(
  '/fees/records/:id/statement-pdf',
  validate(idParamSchema, 'params'),
  getStudentSingleFeeStatementPdfController
);

router.use('/transport', studentTransportRouter);
router.use('/scholarships', studentScholarshipRouter);
router.use('/marks', studentMarksRouter);
router.use('/fee-statements', studentFeeStatementsRouter);
router.get('/results', getStudentResultsController);
router.get('/directory', getStudentDirectoryController);

router.get('/support-tickets', listStudentSupportTicketsController);
router.post(
  '/support-tickets',
  validate(createStudentSupportTicketSchema),
  createStudentSupportTicketController
);
router.get(
  '/support-tickets/:id/messages',
  validate(idParamSchema, 'params'),
  getStudentTicketMessagesController
);
router.post(
  '/support-tickets/:id/messages',
  validate(idParamSchema, 'params'),
  validate(ticketMessageBodySchema),
  postStudentTicketMessageController
);

export default router;
