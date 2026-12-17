import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { runDailyAttendanceJob } from '../../jobs/attendance.scheduler.js';
import {
  calculateWorkHours,
  getMonthBoundsUtc,
  toUtcDateOnly,
} from '../../utils/date.js';

function serializeAttendanceRow(row) {
  return {
    ...row,
    workHours:
      row.workHours !== null && row.workHours !== undefined
        ? Number(row.workHours)
        : null,
  };
}

export async function listAdminAttendance({
  date,
  month,
  year,
  employeeId,
  departmentId,
  status,
}) {
  const where = {};

  if (date) {
    const parsed = toUtcDateOnly(date);
    if (!parsed) throw new AppError('Invalid date filter.', 400);
    where.date = parsed;
  } else if (month && year) {
    const { start, end } = getMonthBoundsUtc(month, year);
    where.date = { gte: start, lte: end };
  } else if (year) {
    where.date = {
      gte: new Date(Date.UTC(year, 0, 1)),
      lte: new Date(Date.UTC(year, 11, 31)),
    };
  }

  if (employeeId) where.employeeId = employeeId;
  if (status) where.status = status;
  if (departmentId) {
    where.employee = { departmentId };
  }

  const rows = await prisma.staffAttendance.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          employeeRole: true,
          department: {
            select: { id: true, name: true, code: true },
          },
        },
      },
    },
    orderBy: [{ date: 'desc' }, { employee: { firstName: 'asc' } }],
  });

  return rows.map(serializeAttendanceRow);
}

export async function markEmployeeAttendance({
  employeeId,
  date,
  status,
  punchInTime,
  punchOutTime,
  remarks,
}) {
  const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
  if (!employee) {
    throw new AppError('Employee not found.', 404);
  }

  const dateOnly = toUtcDateOnly(date);
  if (!dateOnly) {
    throw new AppError('Invalid attendance date.', 400);
  }

  if (punchInTime && punchOutTime && punchOutTime <= punchInTime) {
    throw new AppError('Punch-out time must be after punch-in time.', 400);
  }

  const workHours = calculateWorkHours(punchInTime, punchOutTime);

  const record = await prisma.staffAttendance.upsert({
    where: {
      employeeId_date: {
        employeeId,
        date: dateOnly,
      },
    },
    create: {
      employeeId,
      date: dateOnly,
      status,
      punchInTime: punchInTime || null,
      punchOutTime: punchOutTime || null,
      workHours,
      remarks: remarks || null,
    },
    update: {
      status,
      punchInTime: punchInTime ?? null,
      punchOutTime: punchOutTime ?? null,
      workHours,
      remarks: remarks ?? null,
    },
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          department: { select: { id: true, name: true, code: true } },
        },
      },
    },
  });

  return serializeAttendanceRow(record);
}

export async function listAllCorrections({ status }) {
  const where = {};
  if (status) where.status = status;

  return prisma.attendanceCorrection.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          department: { select: { id: true, name: true, code: true } },
        },
      },
    },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function reviewAttendanceCorrection(
  correctionId,
  adminId,
  { status, adminRemarks }
) {
  const correction = await prisma.attendanceCorrection.findUnique({
    where: { id: correctionId },
  });

  if (!correction) {
    throw new AppError('Attendance correction request not found.', 404);
  }

  if (correction.status !== 'PENDING') {
    throw new AppError('This correction request has already been reviewed.', 400);
  }

  return prisma.$transaction(async (tx) => {
    const updatedCorrection = await tx.attendanceCorrection.update({
      where: { id: correctionId },
      data: {
        status,
        reviewedByAdminId: adminId,
        adminRemarks: adminRemarks || null,
      },
    });

    if (status === 'APPROVED') {
      const existingAtt = await tx.staffAttendance.findUnique({
        where: {
          employeeId_date: {
            employeeId: correction.employeeId,
            date: correction.attendanceDate,
          },
        },
      });

      const finalPunchIn =
        correction.requestedPunchIn || existingAtt?.punchInTime || null;
      const finalPunchOut =
        correction.requestedPunchOut || existingAtt?.punchOutTime || null;
      const workHours =
        calculateWorkHours(finalPunchIn, finalPunchOut) ??
        (existingAtt?.workHours !== null && existingAtt?.workHours !== undefined
          ? Number(existingAtt.workHours)
          : null);

      const finalStatus =
        workHours !== null && workHours < 4 ? 'HALF_DAY' : 'PRESENT';

      await tx.staffAttendance.upsert({
        where: {
          employeeId_date: {
            employeeId: correction.employeeId,
            date: correction.attendanceDate,
          },
        },
        create: {
          employeeId: correction.employeeId,
          date: correction.attendanceDate,
          punchInTime: finalPunchIn,
          punchOutTime: finalPunchOut,
          workHours,
          status: finalStatus,
          remarks: `Correction approved: ${correction.reason}`,
        },
        update: {
          punchInTime: finalPunchIn,
          punchOutTime: finalPunchOut,
          workHours,
          status: finalStatus,
          remarks: `Correction approved: ${correction.reason}`,
        },
      });
    }

    return updatedCorrection;
  });
}

export async function triggerAttendanceScheduler(targetDate) {
  return runDailyAttendanceJob(targetDate);
}
