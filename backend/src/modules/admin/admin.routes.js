import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const [
      totalDepartments,
      totalStaff,
      totalStudents,
      pendingStaffLeaves,
      openSupportTickets,
    ] = await Promise.all([
      prisma.department.count({ where: { isActive: true } }),
      prisma.employee.count({ where: { isActive: true } }),
      prisma.student.count({ where: { isActive: true } }),
      prisma.staffLeave.count({ where: { status: 'PENDING' } }),
      prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    ]);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Admin dashboard summary fetched.',
      data: {
        stats: {
          totalDepartments,
          totalStaff,
          totalStudents,
          pendingStaffLeaves,
          openSupportTickets,
        },
      },
    });
  })
);

export default router;
