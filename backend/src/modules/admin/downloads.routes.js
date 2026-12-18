import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  downloadAttendanceCsvController,
  downloadEmployeesCsvController,
  downloadLeavesCsvController,
  downloadPayrollCsvController,
  downloadStudentsCsvController,
} from './downloads.controller.js';
import {
  monthYearDownloadQuerySchema,
  yearDownloadQuerySchema,
} from './downloads.schema.js';

const router = Router();

router.get('/employees.csv', downloadEmployeesCsvController);
router.get('/students.csv', downloadStudentsCsvController);
router.get(
  '/attendance.csv',
  validate(monthYearDownloadQuerySchema, 'query'),
  downloadAttendanceCsvController
);
router.get(
  '/payroll.csv',
  validate(monthYearDownloadQuerySchema, 'query'),
  downloadPayrollCsvController
);
router.get(
  '/leaves.csv',
  validate(yearDownloadQuerySchema, 'query'),
  downloadLeavesCsvController
);

export default router;
