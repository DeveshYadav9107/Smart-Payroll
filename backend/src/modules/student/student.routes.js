import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';

const router = Router();

router.use(authenticate, authorizeRoles('STUDENT'));

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const studentId = req.user.id;

    const [attendanceCount, pendingFees, pendingLeaves, openTickets] = await Promise.all([
      prisma.studentAttendance.count({ where: { studentId } }),
      prisma.feeRecord.count({ where: { studentId, status: { in: ['PENDING', 'PARTIAL'] } } }),
      prisma.studentLeave.count({ where: { studentId, status: 'PENDING' } }),
      prisma.supportTicket.count({
        where: { raisedById: studentId, raisedByRole: 'STUDENT', status: { in: ['OPEN', 'IN_PROGRESS'] } },
      }),
    ]);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Student dashboard summary fetched.',
      data: {
        stats: {
          attendanceCount,
          pendingFees,
          pendingLeaves,
          openTickets,
        },
      },
    });
  })
);

export default router;
