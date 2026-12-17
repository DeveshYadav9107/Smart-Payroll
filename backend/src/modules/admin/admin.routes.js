import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { getAdminDashboardController } from './dashboard.controller.js';
import schoolRoutes from './school.routes.js';
import numberSeriesRoutes from './numberSeries.routes.js';
import departmentRoutes from './department.routes.js';
import staffCredentialsRoutes from './staffCredentials.routes.js';
import attendanceRoutes from '../attendance/attendance.routes.js';
import leaveRoutes from '../leave/leave.routes.js';
import reportsRoutes from './reports.routes.js';
import supportTicketsRoutes from './supportTickets.routes.js';
import downloadsRoutes from './downloads.routes.js';
import {
  adminExamsRouter,
  adminNotificationsRouter,
  adminStudentLeavesRouter,
  adminStudentsRouter,
  adminTimetableRouter,
} from '../students/adminStudent.routes.js';
import {
  adminFeesRouter,
  adminPaymentConfigRouter,
} from '../payments/payment.routes.js';
import { adminTransportRouter } from '../transport/transport.routes.js';
import { adminScholarshipRouter } from '../scholarships/scholarship.routes.js';
import { adminTeacherSubjectsRouter } from '../marks/marks.routes.js';
import { adminFeeStatementsRouter } from '../payments/feeStatement.routes.js';
import { adminAcademicResultsRouter } from '../students/academicResult.routes.js';
import { adminHappeningsRouter } from '../happenings/happening.routes.js';
import { adminAuthoritiesRouter } from '../authorities/authority.routes.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/dashboard', getAdminDashboardController);
router.use('/school', schoolRoutes);
router.use('/number-series', numberSeriesRoutes);
router.use('/departments', departmentRoutes);
router.use('/staff-credentials', staffCredentialsRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/leaves', leaveRoutes);
router.use('/reports', reportsRoutes);
router.use('/support-tickets', supportTicketsRoutes);
router.use('/downloads', downloadsRoutes);
router.use('/students', adminStudentsRouter);
router.use('/timetable', adminTimetableRouter);
router.use('/exams', adminExamsRouter);
router.use('/student-leaves', adminStudentLeavesRouter);
router.use('/notifications', adminNotificationsRouter);
router.use('/payment-config', adminPaymentConfigRouter);
router.use('/fees', adminFeesRouter);
router.use('/transport', adminTransportRouter);
router.use('/scholarships', adminScholarshipRouter);
router.use('/teacher-subjects', adminTeacherSubjectsRouter);
router.use('/fee-statements', adminFeeStatementsRouter);
router.use('/academic-results', adminAcademicResultsRouter);
router.use('/happenings', adminHappeningsRouter);
router.use('/authorities', adminAuthoritiesRouter);

export default router;
