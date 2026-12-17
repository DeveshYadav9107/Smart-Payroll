import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { enumerateUtcDates } from '../../utils/date.js';

export async function listAdminStaffLeaves({ status, employeeId, departmentId }) {
  const where = {};
  if (status) where.status = status;
  if (employeeId) where.employeeId = employeeId;
  if (departmentId) {
    where.employee = { departmentId };
  }

  return prisma.staffLeave.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          employeeRole: true,
          department: { select: { id: true, name: true, code: true } },
        },
      },
    },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function reviewAdminStaffLeave(leaveId, adminId, { status, adminRemarks }) {
  const leave = await prisma.staffLeave.findUnique({ where: { id: leaveId } });
  if (!leave) {
    throw new AppError('Leave request not found.', 404);
  }

  if (leave.status !== 'PENDING') {
    throw new AppError('This leave request has already been reviewed.', 400);
  }

  return prisma.$transaction(async (tx) => {
    const updatedLeave = await tx.staffLeave.update({
      where: { id: leaveId },
      data: {
        status,
        reviewedByAdminId: adminId,
        adminRemarks: adminRemarks || null,
      },
      include: {
        employee: {
          select: {
            id: true,
            staffId: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (status === 'APPROVED') {
      const dates = enumerateUtcDates(leave.fromDate, leave.toDate);
      for (const dateObj of dates) {
        await tx.staffAttendance.upsert({
          where: {
            employeeId_date: {
              employeeId: leave.employeeId,
              date: dateObj,
            },
          },
          create: {
            employeeId: leave.employeeId,
            date: dateObj,
            status: 'ON_LEAVE',
            remarks: `Approved leave (${leave.leaveType})`,
          },
          update: {
            status: 'ON_LEAVE',
            remarks: `Approved leave (${leave.leaveType})`,
          },
        });
      }
    }

    return updatedLeave;
  });
}
