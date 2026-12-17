import { Router } from 'express';
import { uploadStudentPhotoMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  bulkMarkStudentAttendanceController,
  bulkUpsertExamResultsController,
  createExamScheduleController,
  createNotificationAdminController,
  createStudentController,
  createTimetableSlotController,
  deleteExamScheduleController,
  deleteNotificationAdminController,
  deleteStudentController,
  deleteTimetableSlotController,
  getStudentByIdController,
  listAdminStudentLeavesController,
  listExamResultsController,
  listExamSchedulesController,
  listNotificationsAdminController,
  listStudentAttendanceController,
  listStudentsController,
  listTimetableController,
  resetStudentPasswordController,
  reviewStudentLeaveController,
  toggleStudentStatusController,
  updateExamScheduleController,
  updateStudentController,
  updateTimetableSlotController,
  uploadStudentPhotoAdminController,
} from './adminStudent.controller.js';
import {
  bulkMarkStudentAttendanceSchema,
  bulkUpsertExamResultsSchema,
  createExamScheduleSchema,
  createNotificationSchema,
  createStudentSchema,
  createTimetableSchema,
  listAdminStudentAttendanceQuerySchema,
  listAdminStudentLeavesQuerySchema,
  listAdminStudentsQuerySchema,
  listExamResultsQuerySchema,
  listExamSchedulesQuerySchema,
  listTimetableQuerySchema,
  resetStudentPasswordSchema,
  reviewStudentLeaveSchema,
  toggleStudentStatusSchema,
  updateExamScheduleSchema,
  updateStudentSchema,
  updateTimetableSchema,
} from './adminStudent.schema.js';

// /api/v1/admin/students
export const adminStudentsRouter = Router();
adminStudentsRouter.get('/', validate(listAdminStudentsQuerySchema, 'query'), listStudentsController);
adminStudentsRouter.get(
  '/attendance',
  validate(listAdminStudentAttendanceQuerySchema, 'query'),
  listStudentAttendanceController
);
adminStudentsRouter.post(
  '/attendance/bulk-mark',
  validate(bulkMarkStudentAttendanceSchema),
  bulkMarkStudentAttendanceController
);
adminStudentsRouter.get('/:id', validate(idParamSchema, 'params'), getStudentByIdController);
adminStudentsRouter.post('/', validate(createStudentSchema), createStudentController);
adminStudentsRouter.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateStudentSchema),
  updateStudentController
);
adminStudentsRouter.post(
  '/:id/photo',
  validate(idParamSchema, 'params'),
  uploadStudentPhotoMemory.single('photo'),
  uploadStudentPhotoAdminController
);
adminStudentsRouter.patch(
  '/:id/status',
  validate(idParamSchema, 'params'),
  validate(toggleStudentStatusSchema),
  toggleStudentStatusController
);
adminStudentsRouter.patch(
  '/:id/reset-password',
  validate(idParamSchema, 'params'),
  validate(resetStudentPasswordSchema),
  resetStudentPasswordController
);
adminStudentsRouter.delete('/:id', validate(idParamSchema, 'params'), deleteStudentController);

// /api/v1/admin/timetable
export const adminTimetableRouter = Router();
adminTimetableRouter.get('/', validate(listTimetableQuerySchema, 'query'), listTimetableController);
adminTimetableRouter.post('/', validate(createTimetableSchema), createTimetableSlotController);
adminTimetableRouter.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateTimetableSchema),
  updateTimetableSlotController
);
adminTimetableRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  deleteTimetableSlotController
);

// /api/v1/admin/exams
export const adminExamsRouter = Router();
adminExamsRouter.get(
  '/schedules',
  validate(listExamSchedulesQuerySchema, 'query'),
  listExamSchedulesController
);
adminExamsRouter.post(
  '/schedules',
  validate(createExamScheduleSchema),
  createExamScheduleController
);
adminExamsRouter.put(
  '/schedules/:id',
  validate(idParamSchema, 'params'),
  validate(updateExamScheduleSchema),
  updateExamScheduleController
);
adminExamsRouter.delete(
  '/schedules/:id',
  validate(idParamSchema, 'params'),
  deleteExamScheduleController
);
adminExamsRouter.get(
  '/results',
  validate(listExamResultsQuerySchema, 'query'),
  listExamResultsController
);
adminExamsRouter.post(
  '/results/bulk',
  validate(bulkUpsertExamResultsSchema),
  bulkUpsertExamResultsController
);

// /api/v1/admin/student-leaves
export const adminStudentLeavesRouter = Router();
adminStudentLeavesRouter.get(
  '/',
  validate(listAdminStudentLeavesQuerySchema, 'query'),
  listAdminStudentLeavesController
);
adminStudentLeavesRouter.patch(
  '/:id/review',
  validate(idParamSchema, 'params'),
  validate(reviewStudentLeaveSchema),
  reviewStudentLeaveController
);

// /api/v1/admin/notifications
export const adminNotificationsRouter = Router();
adminNotificationsRouter.get('/', listNotificationsAdminController);
adminNotificationsRouter.post(
  '/',
  validate(createNotificationSchema),
  createNotificationAdminController
);
adminNotificationsRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  deleteNotificationAdminController
);
