import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { uploadBuffer } from '../../config/storage.js';
import { AppError } from '../../middlewares/error.middleware.js';
import {
  getMonthBoundsUtc,
  getTodayUtcDate,
  roundMoney,
  toUtcDateOnly,
} from '../../utils/date.js';
import { buildSingleFeeStatementPdfBuffer } from '../../utils/pdfStatement.js';
import {
  buildClassSectionPrismaOr,
  getClassNameVariants,
  isSameClassSection,
} from '../../utils/classSection.js';
import {
  enrichSlotWithOverride,
  getCurrentWeekDayDatesUtc,
} from '../../utils/timetableHelper.js';
import { createInitialTicketMessageRow } from '../../utils/supportChat.js';
import { generateNextNumber } from '../../utils/numberSeries.js';
import { getSchoolProfile } from '../admin/school.service.js';
import {
  getActivePaymentConfigForStudent,
  serializeFeePayment,
  serializeFeeRecord,
  signOptionalObjectUrl,
} from '../payments/payment.service.js';
import { listPublishedHappenings } from '../happenings/happening.service.js';
import { getStudentMultiYearResults } from './academicResult.service.js';
import { STUDENT_SAFE_SELECT, uploadStudentPhoto } from './adminStudent.service.js';
import { DAYS_OF_WEEK } from './adminStudent.schema.js';

const WEEKDAY_NAMES = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

const PROOF_MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

function computeAttendanceSummary(records) {
  let present = 0;
  let halfDay = 0;
  let absent = 0;
  let onLeave = 0;

  for (const r of records) {
    if (r.status === 'PRESENT') present += 1;
    else if (r.status === 'HALF_DAY') halfDay += 1;
    else if (r.status === 'ABSENT') absent += 1;
    else if (r.status === 'ON_LEAVE') onLeave += 1;
  }

  const totalMarked = present + halfDay + absent + onLeave;
  const effectivePresent = present + halfDay * 0.5;
  const percentage =
    totalMarked > 0 ? roundMoney((effectivePresent / totalMarked) * 100) : 0;

  return {
    present,
    halfDay,
    absent,
    onLeave,
    totalMarked,
    percentage,
  };
}

function buildStudentNotificationWhere(className) {
  const classVariants = getClassNameVariants(className).map((c) => ({
    targetClass: { equals: c, mode: 'insensitive' },
  }));

  return {
    OR: [
      { isGlobal: true },
      {
        targetRole: 'STUDENT',
        OR: [{ targetClass: null }, { targetClass: '' }, ...classVariants],
      },
    ],
  };
}

export async function getStudentDashboard(studentId) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: STUDENT_SAFE_SELECT,
  });
  if (!student) {
    throw new AppError('Student profile not found.', 404);
  }

  const todayUtc = getTodayUtcDate();
  const todayDayName = WEEKDAY_NAMES[todayUtc.getUTCDay()];
  const notificationWhere = buildStudentNotificationWhere(student.className);

  const [
    attendanceRecords,
    feeRecords,
    upcomingExams,
    latestNotifications,
    announcementsCount,
    todayTimetable,
    marksCount,
    resultsData,
    recentHappenings,
    photoUrl,
  ] = await Promise.all([
    prisma.studentAttendance.findMany({
      where: { studentId },
      select: { status: true },
    }),
    prisma.feeRecord.findMany({
      where: { studentId },
      select: { totalAmount: true, paidAmount: true, dueDate: true, status: true },
      orderBy: [{ dueDate: 'asc' }],
    }),
    prisma.examSchedule.findMany({
      where: {
        className: student.className,
        section: student.section,
        examDate: { gte: todayUtc },
      },
      orderBy: [{ examDate: 'asc' }, { startTime: 'asc' }],
      take: 5,
    }),
    prisma.notification.findMany({
      where: notificationWhere,
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      take: 5,
    }),
    prisma.notification.count({
      where: notificationWhere,
    }),
    prisma.timetable.findMany({
      where: {
        dayOfWeek: todayDayName,
        OR: buildClassSectionPrismaOr([student]),
      },
      orderBy: { periodNumber: 'asc' },
    }),
    prisma.examResult.count({
      where: { studentId },
    }),
    getStudentMultiYearResults(studentId),
    listPublishedHappenings(),
    signOptionalObjectUrl(student.photoKey, 300),
  ]);

  const matchedTodayTimetable = (todayTimetable || []).filter((slot) =>
    isSameClassSection(slot, student)
  );
  const todayOverrides =
    matchedTodayTimetable.length > 0
      ? await prisma.timetableOverride.findMany({
          where: {
            timetableId: { in: matchedTodayTimetable.map((s) => s.id) },
            date: todayUtc,
          },
        })
      : [];
  const todayOverrideMap = new Map(todayOverrides.map((ov) => [ov.timetableId, ov]));
  const enrichedTodayTimetable = matchedTodayTimetable.map((slot) =>
    enrichSlotWithOverride(slot, todayOverrideMap.get(slot.id))
  );

  const attendance = computeAttendanceSummary(attendanceRecords);

  let totalFees = 0;
  let totalPaid = 0;
  let underReviewCount = 0;
  let nearestFeeDueDate = null;
  for (const f of feeRecords) {
    const net = Number(f.totalAmount || 0);
    const paid = Number(f.paidAmount || 0);
    totalFees += net;
    totalPaid += paid;
    if (f.status === 'UNDER_REVIEW') underReviewCount += 1;
    if (f.status !== 'PAID' && net - paid > 0 && f.dueDate) {
      if (!nearestFeeDueDate || new Date(f.dueDate) < new Date(nearestFeeDueDate)) {
        nearestFeeDueDate = f.dueDate;
      }
    }
  }

  return {
    student: { ...student, photoUrl },
    attendance,
    attendancePercentage: attendance.percentage,
    fees: {
      totalFees: roundMoney(totalFees),
      totalPaid: roundMoney(totalPaid),
      totalPending: Math.max(0, roundMoney(totalFees - totalPaid)),
      underReviewCount,
    },
    nearestFeeDueDate,
    announcementsCount,
    marksCount,
    overallResultPercentage: resultsData.cumulativePercentage,
    overallResultGrade: resultsData.cumulativeGrade,
    upcomingExams,
    upcomingExamsCount: upcomingExams.length,
    latestNotifications,
    todayTimetable: enrichedTodayTimetable,
    recentHappenings: recentHappenings.slice(0, 3),
  };
}

export async function getStudentProfile(studentId) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: STUDENT_SAFE_SELECT,
  });
  if (!student) throw new AppError('Student profile not found.', 404);
  const photoUrl = await signOptionalObjectUrl(student.photoKey, 300);
  return { ...student, photoUrl };
}

export async function updateStudentProfile(studentId, { phone, address, guardianPhone }) {
  const updated = await prisma.student.update({
    where: { id: studentId },
    data: {
      phone,
      address,
      guardianPhone,
    },
    select: STUDENT_SAFE_SELECT,
  });
  const photoUrl = await signOptionalObjectUrl(updated.photoKey, 300);
  return { ...updated, photoUrl };
}

export async function uploadOwnStudentPhoto(studentId, file) {
  return uploadStudentPhoto(studentId, file);
}

export async function getStudentAttendance(studentId, { month, year }) {
  const where = { studentId };

  if (month && year) {
    const { start, end } = getMonthBoundsUtc(month, year);
    where.date = { gte: start, lte: end };
  } else if (year) {
    where.date = {
      gte: new Date(Date.UTC(year, 0, 1)),
      lte: new Date(Date.UTC(year, 11, 31)),
    };
  }

  const records = await prisma.studentAttendance.findMany({
    where,
    orderBy: { date: 'desc' },
  });

  return {
    records,
    summary: computeAttendanceSummary(records),
  };
}

export async function getStudentTimetable(studentId) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { className: true, section: true },
  });
  if (!student) throw new AppError('Student not found.', 404);

  const candidateSlots = await prisma.timetable.findMany({
    where: {
      OR: buildClassSectionPrismaOr([student]),
    },
    orderBy: [{ periodNumber: 'asc' }],
  });

  const baseSlots = candidateSlots.filter((s) => isSameClassSection(s, student));
  const weekDayDates = getCurrentWeekDayDatesUtc(getTodayUtcDate());
  const weekDateValues = Object.values(weekDayDates);

  const overrides =
    baseSlots.length > 0
      ? await prisma.timetableOverride.findMany({
          where: {
            timetableId: { in: baseSlots.map((s) => s.id) },
            date: { in: weekDateValues },
          },
        })
      : [];

  const overrideMap = new Map(
    overrides.map((ov) => [
      `${ov.timetableId}::${ov.date.toISOString().slice(0, 10)}`,
      ov,
    ])
  );

  const grouped = {};
  for (const day of DAYS_OF_WEEK) {
    grouped[day] = [];
  }

  const enrichedSlots = baseSlots.map((slot) => {
    const key = String(slot.dayOfWeek || '').toUpperCase();
    const targetDate = weekDayDates[key];
    const ovKey = targetDate ? `${slot.id}::${targetDate.toISOString().slice(0, 10)}` : '';
    const enriched = enrichSlotWithOverride(slot, overrideMap.get(ovKey));
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(enriched);
    return enriched;
  });

  return {
    className: student.className,
    section: student.section,
    grouped,
    slots: enrichedSlots,
  };
}

export async function getStudentExams(studentId) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { className: true, section: true },
  });
  if (!student) throw new AppError('Student not found.', 404);

  const [schedules, results] = await Promise.all([
    prisma.examSchedule.findMany({
      where: {
        className: student.className,
        section: student.section,
      },
      orderBy: [{ examDate: 'asc' }, { startTime: 'asc' }],
    }),
    prisma.examResult.findMany({
      where: { studentId },
      include: {
        examSchedule: true,
      },
      orderBy: [{ examSchedule: { examDate: 'desc' } }],
    }),
  ]);

  let totalMarksObtained = 0;
  let totalMaxMarks = 0;
  for (const r of results) {
    totalMarksObtained += Number(r.marksObtained || 0);
    totalMaxMarks += Number(r.maxMarks || 0);
  }

  const overallPercentage =
    totalMaxMarks > 0 ? roundMoney((totalMarksObtained / totalMaxMarks) * 100) : 0;

  return {
    schedules,
    results,
    summary: {
      totalExamsWithResults: results.length,
      totalMarksObtained: roundMoney(totalMarksObtained),
      totalMaxMarks: roundMoney(totalMaxMarks),
      overallPercentage,
    },
  };
}

export async function listStudentLeaves(studentId) {
  return prisma.studentLeave.findMany({
    where: { studentId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function applyStudentLeave(studentId, { fromDate, toDate, reason }) {
  const start = toUtcDateOnly(fromDate);
  const end = toUtcDateOnly(toDate);

  if (!start || !end) throw new AppError('Invalid leave dates.', 400);
  if (end < start) throw new AppError('To date must be on or after From date.', 400);

  const overlapping = await prisma.studentLeave.findFirst({
    where: {
      studentId,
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

  return prisma.studentLeave.create({
    data: {
      studentId,
      fromDate: start,
      toDate: end,
      reason,
      status: 'PENDING',
    },
  });
}

export async function cancelStudentLeave(studentId, leaveId) {
  const leave = await prisma.studentLeave.findUnique({ where: { id: leaveId } });
  if (!leave) throw new AppError('Leave application not found.', 404);

  if (leave.studentId !== studentId) {
    throw new AppError('Access denied. You cannot cancel another student’s leave.', 403);
  }

  if (leave.status !== 'PENDING') {
    throw new AppError('Only pending leave applications can be cancelled.', 400);
  }

  await prisma.studentLeave.delete({ where: { id: leaveId } });
  return { id: leaveId };
}

export async function listStudentNotifications(studentId) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { className: true },
  });
  if (!student) throw new AppError('Student not found.', 404);

  return prisma.notification.findMany({
    where: buildStudentNotificationWhere(student.className),
    orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
  });
}

// ============================================================================
// STUDENT FEES & PAYMENTS
// ============================================================================

export async function listStudentFeesAndPayments(studentId) {
  const [records, payments] = await Promise.all([
    prisma.feeRecord.findMany({
      where: { studentId },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.feePayment.findMany({
      where: { studentId },
      include: {
        feeRecord: {
          select: { id: true, feeTitle: true, academicYear: true },
        },
      },
      orderBy: { paidAt: 'desc' },
    }),
  ]);

  const serializedRecords = records.map(serializeFeeRecord);
  const serializedPayments = await Promise.all(
    payments.map(async (p) => {
      const proofImageUrl = await signOptionalObjectUrl(p.proofImageKey, 300);
      return serializeFeePayment(p, proofImageUrl);
    })
  );

  let totalOriginalFees = 0;
  let totalScholarshipDiscount = 0;
  let totalFees = 0;
  let totalPaid = 0;
  for (const r of serializedRecords) {
    totalOriginalFees += r.originalAmount;
    totalScholarshipDiscount += r.scholarshipDiscount;
    totalFees += r.totalAmount;
    totalPaid += r.paidAmount;
  }

  return {
    records: serializedRecords,
    payments: serializedPayments,
    summary: {
      totalOriginalFees: roundMoney(totalOriginalFees),
      totalScholarshipDiscount: roundMoney(totalScholarshipDiscount),
      totalFees: roundMoney(totalFees),
      totalPaid: roundMoney(totalPaid),
      totalPending: Math.max(0, roundMoney(totalFees - totalPaid)),
    },
  };
}

export async function getStudentPaymentConfig() {
  return getActivePaymentConfigForStudent();
}

export async function submitStudentFeePayment(
  studentId,
  { feeRecordId, amount, paymentMethod, transactionRef, file }
) {
  const feeRecord = await prisma.feeRecord.findUnique({
    where: { id: feeRecordId },
  });

  if (!feeRecord) {
    throw new AppError('Fee record not found.', 404);
  }

  if (feeRecord.studentId !== studentId) {
    throw new AppError('Access denied. This fee record belongs to another student.', 403);
  }

  if (feeRecord.status === 'PAID') {
    throw new AppError('This fee record is already fully paid.', 400);
  }

  const remainingDue = roundMoney(
    Number(feeRecord.totalAmount) - Number(feeRecord.paidAmount)
  );
  const requestedAmount = roundMoney(amount);

  if (requestedAmount <= 0 || requestedAmount > remainingDue) {
    throw new AppError(
      `Payment amount must be between 0.01 and remaining due (${remainingDue}).`,
      400
    );
  }

  const pendingPayments = await prisma.feePayment.aggregate({
    where: {
      feeRecordId,
      status: 'PENDING',
    },
    _sum: { amount: true },
  });
  const pendingTotal = roundMoney(pendingPayments._sum.amount || 0);
  if (requestedAmount > roundMoney(remainingDue - pendingTotal)) {
    throw new AppError(
      `Pending verification payments (${pendingTotal}) already cover part of the balance. Maximum allowed now: ${roundMoney(remainingDue - pendingTotal)}.`,
      400
    );
  }

  let proofImageKey = null;
  if (file && Buffer.isBuffer(file.buffer)) {
    const ext = PROOF_MIME_TO_EXT[file.mimetype];
    if (!ext) {
      throw new AppError(
        'Unsupported proof file type. Allowed: PNG, JPEG, WEBP, PDF.',
        400
      );
    }
    proofImageKey = `fee-proofs/${studentId}/${crypto.randomUUID()}.${ext}`;
    await uploadBuffer({
      buffer: file.buffer,
      key: proofImageKey,
      contentType: file.mimetype,
      metadata: {
        studentId,
        feeRecordId,
      },
    });
  }

  const createdPayment = await prisma.$transaction(async (tx) => {
    const receiptNumber = await generateNextNumber(tx, 'RECEIPT', {
      fallback: {
        prefix: 'RCPT-',
        currentNumber: 0,
        paddingLength: 5,
      },
    });

    const payment = await tx.feePayment.create({
      data: {
        feeRecordId,
        studentId,
        amount: requestedAmount,
        paymentMethod,
        transactionRef: transactionRef || null,
        receiptNumber,
        proofImageKey,
        status: 'PENDING',
      },
    });

    await tx.feeRecord.update({
      where: { id: feeRecordId },
      data: { status: 'UNDER_REVIEW' },
    });

    return payment;
  });

  const proofImageUrl = await signOptionalObjectUrl(createdPayment.proofImageKey, 300);
  return serializeFeePayment(createdPayment, proofImageUrl);
}

export async function getStudentFeePaymentReceipt(studentId, paymentId) {
  const payment = await prisma.feePayment.findUnique({
    where: { id: paymentId },
    include: {
      feeRecord: true,
      student: { select: STUDENT_SAFE_SELECT },
    },
  });

  if (!payment) {
    throw new AppError('Payment receipt not found.', 404);
  }

  if (payment.studentId !== studentId) {
    throw new AppError('Access denied. This payment receipt belongs to another student.', 403);
  }

  const [school, proofImageUrl] = await Promise.all([
    getSchoolProfile(),
    signOptionalObjectUrl(payment.proofImageKey, 300),
  ]);

  return {
    payment: serializeFeePayment(
      {
        ...payment,
        feeRecord: undefined,
        student: undefined,
      },
      proofImageUrl
    ),
    feeRecord: serializeFeeRecord(payment.feeRecord),
    student: payment.student,
    school,
  };
}

export async function getStudentSingleFeeStatementPdf(studentId, feeRecordId) {
  const feeRecord = await prisma.feeRecord.findUnique({
    where: { id: feeRecordId },
    include: {
      student: { select: STUDENT_SAFE_SELECT },
      payments: {
        orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
      },
    },
  });

  if (!feeRecord) {
    throw new AppError('Fee record not found.', 404);
  }

  if (feeRecord.studentId !== studentId) {
    throw new AppError('Access denied. This fee record belongs to another student.', 403);
  }

  const school = await getSchoolProfile();
  const buffer = await buildSingleFeeStatementPdfBuffer({
    school,
    student: feeRecord.student,
    feeRecord: serializeFeeRecord(feeRecord),
    payments: feeRecord.payments || [],
  });

  const safeRoll = String(
    feeRecord.student.rollNumber || feeRecord.student.studentCode || 'Student'
  ).replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeTitle = String(feeRecord.feeTitle || 'Fee').replace(/[^a-zA-Z0-9_-]/g, '_');

  return {
    filename: `RMS_Fee_Statement_${safeRoll}_${safeTitle}.pdf`,
    buffer,
  };
}

// ============================================================================
// STUDENT SUPPORT TICKETS
// ============================================================================

export async function listStudentSupportTickets(studentId) {
  return prisma.supportTicket.findMany({
    where: {
      raisedById: studentId,
      raisedByRole: 'STUDENT',
    },
    include: {
      _count: {
        select: { messages: true },
      },
    },
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function createStudentSupportTicket(
  studentId,
  { subject, category, message }
) {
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
        raisedById: studentId,
        raisedByRole: 'STUDENT',
        subject,
        category,
        message,
        status: 'OPEN',
      },
    });

    await createInitialTicketMessageRow(tx, {
      ticket,
      senderId: studentId,
      senderRole: 'STUDENT',
    });

    return ticket;
  });
}
