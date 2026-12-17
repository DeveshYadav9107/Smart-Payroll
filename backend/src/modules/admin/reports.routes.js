import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  attendanceReportController,
  leavesReportController,
  payrollReportController,
} from './reports.controller.js';
import {
  attendanceReportQuerySchema,
  leavesReportQuerySchema,
  payrollReportQuerySchema,
} from './reports.schema.js';

const router = Router();

router.get(
  '/attendance',
  validate(attendanceReportQuerySchema, 'query'),
  attendanceReportController
);
router.get(
  '/payroll',
  validate(payrollReportQuerySchema, 'query'),
  payrollReportController
);
router.get(
  '/leaves',
  validate(leavesReportQuerySchema, 'query'),
  leavesReportController
);

export default router;
