import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { uploadDocumentMemory, uploadPhotoMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  applyStaffLeaveController,
  attendanceHistoryController,
  cancelStaffLeaveController,
  createCorrectionController,
  createStaffSupportTicketController,
  deleteStaffDocumentController,
  getStaffDocumentDownloadUrlController,
  getStaffPayslipReceiptController,
  getStaffProfileController,
  getStaffTicketMessagesController,
  getTodayAttendanceController,
  listCorrectionsController,
  listStaffDocumentsController,
  listStaffLeavesController,
  listStaffPayslipsController,
  listStaffSupportTicketsController,
  postStaffTicketMessageController,
  punchInController,
  punchOutController,
  staffDashboardController,
  updateStaffProfileController,
  uploadOwnStaffPhotoController,
  uploadStaffDocumentController,
} from './staff.controller.js';
import {
  applyLeaveSchema,
  attendanceHistoryQuerySchema,
  createCorrectionSchema,
  createSupportTicketSchema,
  payslipsQuerySchema,
  punchInOutSchema,
  updateStaffProfileSchema,
  uploadDocumentSchema,
} from './staff.schema.js';
import { staffMarksRouter } from '../marks/marks.routes.js';
import { staffAnnouncementsRouter } from '../announcements/announcement.routes.js';
import { staffHappeningsRouter } from '../happenings/happening.routes.js';
import { getStaffAuthoritiesController } from './teacherOps.controller.js';
import {
  staffStudentAttendanceRouter,
  staffTimetableRouter,
} from './teacherOps.routes.js';
import { ticketMessageBodySchema } from '../../utils/supportChat.js';

const router = Router();

router.use(authenticate, authorizeRoles('STAFF'));

router.get('/dashboard', staffDashboardController);
router.get('/profile', getStaffProfileController);
router.put('/profile', validate(updateStaffProfileSchema), updateStaffProfileController);
router.post('/profile/photo', uploadPhotoMemory.single('photo'), uploadOwnStaffPhotoController);

// Attendance & Corrections
router.get('/attendance/today', getTodayAttendanceController);
router.post('/attendance/punch-in', validate(punchInOutSchema), punchInController);
router.post('/attendance/punch-out', validate(punchInOutSchema), punchOutController);
router.get(
  '/attendance/history',
  validate(attendanceHistoryQuerySchema, 'query'),
  attendanceHistoryController
);
router.get('/attendance/corrections', listCorrectionsController);
router.post(
  '/attendance/corrections',
  validate(createCorrectionSchema),
  createCorrectionController
);

// Leave Management
router.get('/leaves', listStaffLeavesController);
router.post('/leaves', validate(applyLeaveSchema), applyStaffLeaveController);
router.delete('/leaves/:id', validate(idParamSchema, 'params'), cancelStaffLeaveController);

// Salary & Payslips
router.get(
  '/payroll/payslips',
  validate(payslipsQuerySchema, 'query'),
  listStaffPayslipsController
);
router.get(
  '/payroll/payslips/:id/receipt',
  validate(idParamSchema, 'params'),
  getStaffPayslipReceiptController
);

// Documents Vault
router.get('/documents', listStaffDocumentsController);
router.post(
  '/documents',
  uploadDocumentMemory.single('file'),
  validate(uploadDocumentSchema),
  uploadStaffDocumentController
);
router.get(
  '/documents/:id/download-url',
  validate(idParamSchema, 'params'),
  getStaffDocumentDownloadUrlController
);
router.delete(
  '/documents/:id',
  validate(idParamSchema, 'params'),
  deleteStaffDocumentController
);

// Help & Support
router.get('/support-tickets', listStaffSupportTicketsController);
router.post(
  '/support-tickets',
  validate(createSupportTicketSchema),
  createStaffSupportTicketController
);
router.get(
  '/support-tickets/:id/messages',
  validate(idParamSchema, 'params'),
  getStaffTicketMessagesController
);
router.post(
  '/support-tickets/:id/messages',
  validate(idParamSchema, 'params'),
  validate(ticketMessageBodySchema),
  postStaffTicketMessageController
);

// Student Marks Entry, Scoped Announcements, First-Period Attendance, Teacher Timetable & Happenings
router.use('/marks', staffMarksRouter);
router.use('/announcements', staffAnnouncementsRouter);
router.use('/student-attendance', staffStudentAttendanceRouter);
router.use('/timetable', staffTimetableRouter);
router.use('/happenings', staffHappeningsRouter);
router.get('/authorities', getStaffAuthoritiesController);

export default router;
