import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import {
  deleteObject,
  getSignedDownloadUrl,
  uploadBuffer,
} from '../../config/storage.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { EMPLOYEE_SAFE_SELECT, uploadEmployeePhoto } from '../employees/employee.service.js';
import { signOptionalObjectUrl } from '../payments/payment.service.js';
import {
  buildPayslipReceiptPayload,
  serializePayrollRecord,
} from '../payroll/receipt.helper.js';
import {
  calculateWorkHours,
  getMonthBoundsUtc,
  getTodayUtcDate,
  toUtcDateOnly,
} from '../../utils/date.js';
import { generateNextNumber } from '../../utils/numberSeries.js';
import { createInitialTicketMessageRow } from '../../utils/supportChat.js';
import { getDayNameFromUtcDate, getTeacherTimetableSlots } from '../../utils/timetableHelper.js';

const DOC_MIME_TO_EXT = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

function serializeStaffAttendance(record) {
  if (!record) return null;
  return {
    ...record,
    workHours: record.workHours !== null && record.workHours !== undefined
      ? Number(record.workHours)
      : null,
  };
}

function serializeEmployeeProfile(emp) {
  if (!emp) return null;
  const baseSalary = Number(emp.baseSalary || 0);
  const hra = Number(emp.hra || 0);
  const allowances = Number(emp.allowances || 0);
  const pfDeduction = Number(emp.pfDeduction || 0);
  const taxDeduction = Number(emp.taxDeduction || 0);
  const grossSalary = baseSalary + hra + allowances;
  const netSalary = Math.max(0, grossSalary - pfDeduction - taxDeduction);

  return {
    ...emp,
    baseSalary,
    hra,
    allowances,
    pfDeduction,
    taxDeduction,
    grossSalary,
    netSalary,
  };
}

export async function getStaffDashboard(employeeId) {
  const todayUtc = getTodayUtcDate();
  const todayDayName = getDayNameFromUtcDate(todayUtc);
  const currentMonth = todayUtc.getUTCMonth() + 1;
  const currentYear = todayUtc.getUTCFullYear();
  const { start: monthStart, end: monthEnd } = getMonthBoundsUtc(currentMonth, currentYear);

  const [
    employee,
    todayAttendance,
    monthGroups,
    pendingLeavesCount,
    latestPayslip,
    openTicketsCount,
    upcomingHolidays,
    assignedSubjectsCount,
    announcementsCount,
    happeningsCount,
    timetableInfo,
  ] = await Promise.all([
    prisma.employee.findUnique({
      where: { id: employeeId },
      select: {
        id: true,
        staffId: true,
        firstName: true,
        lastName: true,
        email: true,
        designation: true,
        employeeRole: true,
        photoKey: true,
        department: { select: { name: true } },
      },
    }),
    prisma.staffAttendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: todayUtc,
        },
      },
    }),
    prisma.staffAttendance.groupBy({
      by: ['status'],
      where: {
        employeeId,
        date: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
      _count: { _all: true },
    }),
    prisma.staffLeave.count({
      where: { employeeId, status: 'PENDING' },
    }),
    prisma.payroll.findFirst({
      where: {
        employeeId,
        status: { in: ['GENERATED', 'PAID'] },
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    }),
    prisma.supportTicket.count({
      where: {
        raisedById: employeeId,
        raisedByRole: 'STAFF',
        status: { in: ['OPEN', 'IN_PROGRESS'] },
      },
    }),
    prisma.holiday.findMany({
      where: { date: { gte: todayUtc } },
      orderBy: { date: 'asc' },
      take: 5,
    }),
    prisma.teacherSubjectAssignment.count({
      where: { employeeId, isActive: true },
    }),
    prisma.notification.count({
      where: {
        OR: [{ postedByStaffId: employeeId }, { isGlobal: true }, { targetRole: 'STAFF' }],
      },
    }),
    prisma.happening.count({
      where: { OR: [{ isPublished: true }, { postedByStaffId: employeeId }] },
    }),
    getTeacherTimetableSlots(prisma, employeeId),
  ]);

  const monthSummary = {
    present: 0,
    halfDay: 0,
    onLeave: 0,
    absent: 0,
  };

  for (const row of monthGroups) {
    const count = row._count._all;
    if (row.status === 'PRESENT') monthSummary.present = count;
    if (row.status === 'HALF_DAY') monthSummary.halfDay = count;
    if (row.status === 'ON_LEAVE') monthSummary.onLeave = count;
    if (row.status === 'ABSENT') monthSummary.absent = count;
  }

  const todaySlots = (timetableInfo.slots || []).filter(
    (s) => String(s.dayOfWeek || '').toUpperCase() === todayDayName
  );
  const firstPeriodClassesToday = todaySlots
    .filter((s) => Number(s.periodNumber) === 1)
    .map((s) => ({
      timetableId: s.id,
      className: s.className,
      section: s.section,
      subject: s.subject,
      startTime: s.startTime,
      endTime: s.endTime,
      roomNumber: s.roomNumber || null,
    }));

  const serializedLatestPayslip = serializePayrollRecord(latestPayslip);
  const photoUrl = employee ? await signOptionalObjectUrl(employee.photoKey, 300) : null;

  return {
    staff: employee
      ? {
          id: employee.id,
          staffId: employee.staffId,
          firstName: employee.firstName,
          lastName: employee.lastName,
          name: `${employee.firstName} ${employee.lastName}`.trim(),
          email: employee.email,
          designation: employee.designation,
          employeeRole: employee.employeeRole,
          departmentName: employee.department?.name || null,
          photoUrl,
        }
      : null,
    todayClassesCount: todaySlots.length,
    firstPeriodClassesToday,
    assignedSubjectsCount,
    announcementsCount,
    happeningsCount,
    latestNetSalary: serializedLatestPayslip?.netSalary ?? null,
    todayAttendance: {
      punchedIn: Boolean(todayAttendance?.punchInTime),
      punchedOut: Boolean(todayAttendance?.punchOutTime),
      punchInTime: todayAttendance?.punchInTime || null,
      punchOutTime: todayAttendance?.punchOutTime || null,
      workHours:
        todayAttendance?.workHours !== null && todayAttendance?.workHours !== undefined
          ? Number(todayAttendance.workHours)
          : null,
      status: todayAttendance?.status || null,
    },
    monthSummary,
    pendingLeavesCount,
    latestPayslip: serializedLatestPayslip,
    openTicketsCount,
    upcomingHolidays,
  };
}

export async function getStaffProfile(employeeId) {
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: EMPLOYEE_SAFE_SELECT,
  });
  if (!employee) {
    throw new AppError('Staff profile not found.', 404);
  }
  return {
    ...serializeEmployeeProfile(employee),
    photoUrl: await signOptionalObjectUrl(employee.photoKey, 300),
  };
}

export async function updateStaffProfile(employeeId, allowedFields) {
  const updated = await prisma.employee.update({
    where: { id: employeeId },
    data: {
      phone: allowedFields.phone,
      address: allowedFields.address,
      emergencyContact: allowedFields.emergencyContact,
      gender: allowedFields.gender,
      dateOfBirth: allowedFields.dateOfBirth,
    },
    select: EMPLOYEE_SAFE_SELECT,
  });

  return {
    ...serializeEmployeeProfile(updated),
    photoUrl: await signOptionalObjectUrl(updated.photoKey, 300),
  };
}

export async function uploadOwnStaffPhoto(employeeId, file) {
  return uploadEmployeePhoto(employeeId, file);
}

export async function getTodayStaffAttendance(employeeId) {
  const todayUtc = getTodayUtcDate();
  const record = await prisma.staffAttendance.findUnique({
    where: {
      employeeId_date: {
        employeeId,
        date: todayUtc,
      },
    },
  });
  return serializeStaffAttendance(record);
}

export async function punchInStaff(employeeId, { latitude, longitude, remarks }) {
  const todayUtc = getTodayUtcDate();
  const existing = await prisma.staffAttendance.findUnique({
    where: {
      employeeId_date: {
        employeeId,
        date: todayUtc,
      },
    },
  });

  if (existing && existing.punchInTime) {
    throw new AppError('You have already punched in today.', 409);
  }

  const now = new Date();

  const record = existing
    ? await prisma.staffAttendance.update({
        where: { id: existing.id },
        data: {
          punchInTime: now,
          status: 'PRESENT',
          punchInLat: latitude ?? existing.punchInLat,
          punchInLng: longitude ?? existing.punchInLng,
          remarks: remarks ?? existing.remarks,
        },
      })
    : await prisma.staffAttendance.create({
        data: {
          employeeId,
          date: todayUtc,
          punchInTime: now,
          status: 'PRESENT',
          punchInLat: latitude ?? null,
          punchInLng: longitude ?? null,
          remarks: remarks ?? null,
        },
      });

  return serializeStaffAttendance(record);
}

export async function punchOutStaff(employeeId, { latitude, longitude, remarks }) {
  const todayUtc = getTodayUtcDate();
  const existing = await prisma.staffAttendance.findUnique({
    where: {
      employeeId_date: {
        employeeId,
        date: todayUtc,
      },
    },
  });

  if (!existing || !existing.punchInTime) {
    throw new AppError('Cannot punch out before punching in today.', 400);
  }

  if (existing.punchOutTime) {
    throw new AppError('You have already punched out today.', 409);
  }

  const now = new Date();
  const workHours = calculateWorkHours(existing.punchInTime, now) ?? 0;
  const status = workHours < 4 ? 'HALF_DAY' : 'PRESENT';

  const updated = await prisma.staffAttendance.update({
    where: { id: existing.id },
    data: {
      punchOutTime: now,
      workHours,
      status,
      punchOutLat: latitude ?? null,
      punchOutLng: longitude ?? null,
      ...(remarks ? { remarks } : {}),
    },
  });

  return serializeStaffAttendance(updated);
}

export async function listStaffAttendanceHistory(employeeId, { month, year }) {
  const now = new Date();
  const targetMonth = month || now.getUTCMonth() + 1;
  const targetYear = year || now.getUTCFullYear();
  const { start, end } = getMonthBoundsUtc(targetMonth, targetYear);

  const records = await prisma.staffAttendance.findMany({
    where: {
      employeeId,
      date: {
        gte: start,
        lte: end,
      },
    },
    orderBy: { date: 'desc' },
  });

  return records.map(serializeStaffAttendance);
}

export async function listStaffCorrections(employeeId) {
  return prisma.attendanceCorrection.findMany({
    where: { employeeId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createStaffCorrection(employeeId, payload) {
  const attendanceDate = toUtcDateOnly(payload.attendanceDate);
  if (!attendanceDate) {
    throw new AppError('Invalid attendance date.', 400);
  }

  if (
    payload.requestedPunchIn &&
    payload.requestedPunchOut &&
    payload.requestedPunchOut <= payload.requestedPunchIn
  ) {
    throw new AppError('Requested punch-out time must be after punch-in time.', 400);
  }

  return prisma.attendanceCorrection.create({
    data: {
      employeeId,
      attendanceDate,
      requestedPunchIn: payload.requestedPunchIn || null,
      requestedPunchOut: payload.requestedPunchOut || null,
      reason: payload.reason,
      status: 'PENDING',
    },
  });
}

export async function listStaffLeaves(employeeId) {
  const leaves = await prisma.staffLeave.findMany({
    where: { employeeId },
    orderBy: { createdAt: 'desc' },
  });

  const summary = {
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
  };

  for (const item of leaves) {
    if (summary[item.status] !== undefined) {
      summary[item.status] += 1;
    }
  }

  return { leaves, summary };
}

export async function applyStaffLeave(employeeId, { leaveType, fromDate, toDate, reason }) {
  const start = toUtcDateOnly(fromDate);
  const end = toUtcDateOnly(toDate);

  if (!start || !end) {
    throw new AppError('Invalid leave dates.', 400);
  }

  if (end < start) {
    throw new AppError('To date must be on or after From date.', 400);
  }

  const overlapping = await prisma.staffLeave.findFirst({
    where: {
      employeeId,
      status: { in: ['PENDING', 'APPROVED'] },
      fromDate: { lte: end },
      toDate: { gte: start },
    },
  });

  if (overlapping) {
    throw new AppError(
      'You already have a pending or approved leave overlapping these dates.',
      409
    );
  }

  const totalDays = Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;

  return prisma.staffLeave.create({
    data: {
      employeeId,
      leaveType,
      fromDate: start,
      toDate: end,
      totalDays,
      reason,
      status: 'PENDING',
    },
  });
}

export async function cancelStaffLeave(employeeId, leaveId) {
  const leave = await prisma.staffLeave.findUnique({
    where: { id: leaveId },
  });

  if (!leave) {
    throw new AppError('Leave request not found.', 404);
  }

  if (leave.employeeId !== employeeId) {
    throw new AppError('Access denied. You cannot cancel another staff member’s leave.', 403);
  }

  if (leave.status !== 'PENDING') {
    throw new AppError('Only pending leave requests can be cancelled.', 400);
  }

  await prisma.staffLeave.delete({ where: { id: leaveId } });
  return { id: leaveId };
}

export async function listStaffPayslips(employeeId, { year }) {
  const where = {
    employeeId,
    status: { in: ['GENERATED', 'PAID'] },
  };
  if (year) {
    where.year = year;
  }

  const records = await prisma.payroll.findMany({
    where,
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  });

  return records.map(serializePayrollRecord);
}

export async function getStaffPayslipReceipt(employeeId, payrollId) {
  return buildPayslipReceiptPayload(payrollId, {
    expectedEmployeeId: employeeId,
    allowDraft: false,
  });
}

export async function listStaffDocuments(employeeId) {
  return prisma.staffDocument.findMany({
    where: { employeeId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function uploadStaffDocument(employeeId, { title, documentType, file }) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new AppError('Document file is required.', 400);
  }

  const ext = DOC_MIME_TO_EXT[file.mimetype];
  if (!ext) {
    throw new AppError('Unsupported file format. Allowed: PDF, JPEG, PNG.', 400);
  }

  const storageKey = `staff-documents/${employeeId}/${crypto.randomUUID()}.${ext}`;

  await uploadBuffer({
    buffer: file.buffer,
    key: storageKey,
    contentType: file.mimetype,
    metadata: {
      employeeId,
      documentType,
    },
  });

  return prisma.staffDocument.create({
    data: {
      employeeId,
      title,
      documentType,
      storageKey,
      originalFileName: file.originalname || `document.${ext}`,
      mimeType: file.mimetype,
      fileSize: file.size || file.buffer.length,
    },
  });
}

export async function getStaffDocumentDownloadUrl(employeeId, docId) {
  const doc = await prisma.staffDocument.findUnique({ where: { id: docId } });
  if (!doc) {
    throw new AppError('Document not found.', 404);
  }

  if (doc.employeeId !== employeeId) {
    throw new AppError('Access denied. This document belongs to another staff member.', 403);
  }

  const url = await getSignedDownloadUrl({
    key: doc.storageKey,
    expiresInSeconds: 300,
  });

  return {
    url,
    originalFileName: doc.originalFileName,
    mimeType: doc.mimeType,
  };
}

export async function deleteStaffDocument(employeeId, docId) {
  const doc = await prisma.staffDocument.findUnique({ where: { id: docId } });
  if (!doc) {
    throw new AppError('Document not found.', 404);
  }

  if (doc.employeeId !== employeeId) {
    throw new AppError('Access denied. This document belongs to another staff member.', 403);
  }

  await deleteObject(doc.storageKey);
  await prisma.staffDocument.delete({ where: { id: docId } });
  return { id: docId };
}

export async function listStaffSupportTickets(employeeId) {
  return prisma.supportTicket.findMany({
    where: {
      raisedById: employeeId,
      raisedByRole: 'STAFF',
    },
    include: {
      _count: {
        select: { messages: true },
      },
    },
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function createStaffSupportTicket(employeeId, { subject, category, message }) {
  return prisma.$transaction(async (tx) => {
    const ticketNumber = await generateNextNumber(tx, 'TICKET', {
      fallback: {
        prefix: 'TKT-',
        currentNumber: 0,
        paddingLength: 5,
      },
    });

    const ticket = await tx.supportTicket.create({
      data: {
        ticketNumber,
        raisedById: employeeId,
        raisedByRole: 'STAFF',
        subject,
        category,
        message,
        status: 'OPEN',
      },
    });

    await createInitialTicketMessageRow(tx, {
      ticket,
      senderId: employeeId,
      senderRole: 'STAFF',
    });

    return ticket;
  });
}
