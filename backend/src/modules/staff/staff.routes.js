import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';

const router = Router();

router.use(authenticate, authorizeRoles('STAFF'));

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const employeeId = req.user.id;

    const [attendanceCount, pendingLeaves, payrollCount, openTickets] = await Promise.all([
      prisma.staffAttendance.count({ where: { employeeId } }),
      prisma.staffLeave.count({ where: { employeeId, status: 'PENDING' } }),
      prisma.payroll.count({ where: { employeeId } }),
      prisma.supportTicket.count({
        where: { raisedById: employeeId, raisedByRole: 'STAFF', status: { in: ['OPEN', 'IN_PROGRESS'] } },
      }),
    ]);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Staff dashboard summary fetched.',
      data: {
        stats: {
          attendanceCount,
          pendingLeaves,
          payrollCount,
          openTickets,
        },
      },
    });
  })
);

export default router;
