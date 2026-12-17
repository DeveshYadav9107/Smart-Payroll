import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { getAdminDashboardController } from './dashboard.controller.js';
import schoolRoutes from './school.routes.js';
import numberSeriesRoutes from './numberSeries.routes.js';
import departmentRoutes from './department.routes.js';
import staffCredentialsRoutes from './staffCredentials.routes.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/dashboard', getAdminDashboardController);
router.use('/school', schoolRoutes);
router.use('/number-series', numberSeriesRoutes);
router.use('/departments', departmentRoutes);
router.use('/staff-credentials', staffCredentialsRoutes);

export default router;
