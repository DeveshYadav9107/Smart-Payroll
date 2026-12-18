import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  bulkMarkStaffStudentAttendanceController,
  clearStaffDayAbsentController,
  getEligibleAttendanceClassesController,
  getStaffStudentAttendanceController,
  getStaffTimetableController,
  markStaffDayAbsentController,
  setStaffTimetableOverrideController,
} from './teacherOps.controller.js';
import {
  bulkMarkStaffStudentAttendanceSchema,
  eligibleAttendanceQuerySchema,
  getStaffStudentAttendanceQuerySchema,
  staffClearDayAbsentSchema,
  staffDayAbsentSchema,
  staffTimetableOverrideSchema,
  staffTimetableQuerySchema,
} from './teacherOps.schema.js';

export const staffStudentAttendanceRouter = Router();

staffStudentAttendanceRouter.get(
  '/eligible',
  validate(eligibleAttendanceQuerySchema, 'query'),
  getEligibleAttendanceClassesController
);
staffStudentAttendanceRouter.get(
  '/',
  validate(getStaffStudentAttendanceQuerySchema, 'query'),
  getStaffStudentAttendanceController
);
staffStudentAttendanceRouter.post(
  '/bulk-mark',
  validate(bulkMarkStaffStudentAttendanceSchema),
  bulkMarkStaffStudentAttendanceController
);

export const staffTimetableRouter = Router();

staffTimetableRouter.get(
  '/',
  validate(staffTimetableQuerySchema, 'query'),
  getStaffTimetableController
);
staffTimetableRouter.post(
  '/override',
  validate(staffTimetableOverrideSchema),
  setStaffTimetableOverrideController
);
staffTimetableRouter.post(
  '/mark-day-absent',
  validate(staffDayAbsentSchema),
  markStaffDayAbsentController
);
staffTimetableRouter.post(
  '/clear-day-absent',
  validate(staffClearDayAbsentSchema),
  clearStaffDayAbsentController
);
