import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { getTodayUtcDate, toUtcDateOnly } from '../../utils/date.js';
import {
  SCHOOL_DAYS,
  deduplicateFirstPeriodClasses,
  enrichSlotWithOverride,
  findStudentsForClassSection,
  getCurrentWeekDayDatesUtc,
  getDayNameFromUtcDate,
  getTeacherTimetableSlots,
  isFirstPeriodTeacherForClass,
  isSlotOwnedByEmployee,
} from '../../utils/timetableHelper.js';

function formatYmd(utcDate) {
  return utcDate.toISOString().slice(0, 10);
}

// ============================================================================
// FIRST-PERIOD STUDENT ATTENDANCE (STRICT PERIOD-1 AUTHORIZATION)
// ============================================================================

export async function getEligibleFirstPeriodClasses(staffId, { date }) {
  const dateOnly = toUtcDateOnly(date) || getTodayUtcDate();
  const dayOfWeek = getDayNameFromUtcDate(dateOnly);

  const { slots } = await getTeacherTimetableSlots(prisma, staffId);
  const allFirstPeriods = slots.filter((s) => Number(s.periodNumber) === 1);
  const todayFirstPeriods = allFirstPeriods.filter(
    (s) => String(s.dayOfWeek || '').toUpperCase() === dayOfWeek
  );

  const eligibleClasses = deduplicateFirstPeriodClasses(todayFirstPeriods).map((s) => ({
    timetableId: s.id,
    className: s.className,
    section: s.section,
    subject: s.subject,
    startTime: s.startTime,
    endTime: s.endTime,
    roomNumber: s.roomNumber || null,
  }));

  const weeklyFirstPeriods = allFirstPeriods.map((s) => ({
    timetableId: s.id,
    dayOfWeek: s.dayOfWeek,
    className: s.className,
    section: s.section,
    subject: s.subject,
    startTime: s.startTime,
    endTime: s.endTime,
    roomNumber: s.roomNumber || null,
  }));

  return {
    date: formatYmd(dateOnly),
    dayOfWeek,
    eligibleClasses,
    weeklyFirstPeriods,
  };
}

export async function getStaffClassStudentAttendance(
  staffId,
  { className, section, date }
) {
  const dateOnly = toUtcDateOnly(date) || getTodayUtcDate();
  const auth = await isFirstPeriodTeacherForClass(
    prisma,
    staffId,
    className,
    section,
    dateOnly
  );

  if (!auth.authorized) {
    throw new AppError(
      'Only the Period 1 teacher for this class on this day can access or mark attendance.',
      403
    );
  }

  const students = await findStudentsForClassSection(prisma, auth.slot, {
    id: true,
    studentCode: true,
    rollNumber: true,
    firstName: true,
    lastName: true,
    className: true,
    section: true,
  });

  const studentIds = students.map((s) => s.id);
  const existingLogs =
    studentIds.length > 0
      ? await prisma.studentAttendance.findMany({
          where: {
            studentId: { in: studentIds },
            date: dateOnly,
          },
        })
      : [];

  const attMap = new Map(existingLogs.map((a) => [a.studentId, a]));

  const roster = students.map((stu) => {
    const existing = attMap.get(stu.id);
    return {
      ...stu,
      attendanceId: existing?.id || null,
      status: existing?.status || null,
      remarks: existing?.remarks || '',
      markedBy: existing?.markedBy || null,
    };
  });

  return {
    date: formatYmd(dateOnly),
    dayOfWeek: auth.dayOfWeek,
    className: auth.slot.className,
    section: auth.slot.section,
    periodSlot: {
      id: auth.slot.id,
      subject: auth.slot.subject,
      startTime: auth.slot.startTime,
      endTime: auth.slot.endTime,
      roomNumber: auth.slot.roomNumber || null,
    },
    students: roster,
  };
}

export async function bulkMarkStaffStudentAttendance(
  staffId,
  { date, className, section, records }
) {
  const dateOnly = toUtcDateOnly(date);
  if (!dateOnly) {
    throw new AppError('Invalid attendance date.', 400);
  }

  const auth = await isFirstPeriodTeacherForClass(
    prisma,
    staffId,
    className,
    section,
    dateOnly
  );
  if (!auth.authorized) {
    throw new AppError(
      'Forbidden: Only the Period 1 teacher for this class on this day can submit student attendance.',
      403
    );
  }

  const validStudents = await findStudentsForClassSection(prisma, auth.slot, { id: true });
  const validIds = new Set(validStudents.map((s) => s.id));

  const deduplicated = Array.from(
    new Map(records.map((r) => [r.studentId, r])).values()
  );

  for (const r of deduplicated) {
    if (!validIds.has(r.studentId)) {
      throw new AppError(
        `Access denied: One or more students do not belong to Class ${auth.slot.className}-${auth.slot.section}.`,
        403
      );
    }
  }

  const saved = await prisma.$transaction(
    deduplicated.map((r) =>
      prisma.studentAttendance.upsert({
        where: {
          studentId_date: {
            studentId: r.studentId,
            date: dateOnly,
          },
        },
        create: {
          studentId: r.studentId,
          date: dateOnly,
          status: r.status,
          remarks: r.remarks || null,
          markedBy: staffId,
        },
        update: {
          status: r.status,
          remarks: r.remarks ?? null,
          markedBy: staffId,
        },
      })
    )
  );

  return {
    count: saved.length,
    date: formatYmd(dateOnly),
    className: auth.slot.className,
    section: auth.slot.section,
  };
}

// ============================================================================
// TEACHER TIMETABLE & DATE-SPECIFIC TEACHER ABSENT OVERRIDES
// ============================================================================

export async function getStaffTimetableWithOverrides(staffId, { date }) {
  const dateOnly = toUtcDateOnly(date) || getTodayUtcDate();
  const selectedDayOfWeek = getDayNameFromUtcDate(dateOnly);
  const weekDayDates = getCurrentWeekDayDatesUtc(dateOnly);

  const { slots } = await getTeacherTimetableSlots(prisma, staffId);
  const slotIds = slots.map((s) => s.id);

  const targetDates = [dateOnly, ...Object.values(weekDayDates)];
  const uniqueDateMap = new Map(targetDates.map((d) => [formatYmd(d), d]));

  const overrides =
    slotIds.length > 0
      ? await prisma.timetableOverride.findMany({
          where: {
            timetableId: { in: slotIds },
            date: { in: Array.from(uniqueDateMap.values()) },
          },
        })
      : [];

  const overrideMap = new Map(
    overrides.map((ov) => [`${ov.timetableId}::${formatYmd(ov.date)}`, ov])
  );

  const selectedDateKey = formatYmd(dateOnly);
  const selectedDateSchedule = slots
    .filter((s) => String(s.dayOfWeek || '').toUpperCase() === selectedDayOfWeek)
    .sort((a, b) => a.periodNumber - b.periodNumber)
    .map((slot) =>
      enrichSlotWithOverride(slot, overrideMap.get(`${slot.id}::${selectedDateKey}`))
    );

  const weeklySchedule = {};
  for (const day of SCHOOL_DAYS) {
    const dayDateKey = formatYmd(weekDayDates[day]);
    weeklySchedule[day] = slots
      .filter((s) => String(s.dayOfWeek || '').toUpperCase() === day)
      .sort((a, b) => a.periodNumber - b.periodNumber)
      .map((slot) =>
        enrichSlotWithOverride(slot, overrideMap.get(`${slot.id}::${dayDateKey}`))
      );
  }

  return {
    date: selectedDateKey,
    dayOfWeek: selectedDayOfWeek,
    selectedDateSchedule,
    weeklySchedule,
  };
}

export async function setStaffTimetablePeriodOverride(
  staffId,
  { timetableId, date, status, note }
) {
  const dateOnly = toUtcDateOnly(date);
  if (!dateOnly) {
    throw new AppError('Invalid target date.', 400);
  }

  const [slot, employee] = await Promise.all([
    prisma.timetable.findUnique({ where: { id: timetableId } }),
    prisma.employee.findUnique({
      where: { id: staffId },
      select: { id: true, firstName: true, lastName: true, isActive: true },
    }),
  ]);

  if (!slot) {
    throw new AppError('Timetable slot not found.', 404);
  }

  if (!isSlotOwnedByEmployee(slot, employee)) {
    throw new AppError(
      'Access denied. You can only update availability for your own timetable slots.',
      403
    );
  }

  const dayOfWeek = getDayNameFromUtcDate(dateOnly);
  if (String(slot.dayOfWeek || '').toUpperCase() !== dayOfWeek) {
    throw new AppError(
      `This period is scheduled on ${slot.dayOfWeek}, whereas selected date is ${dayOfWeek}.`,
      400
    );
  }

  if (status === 'NORMAL') {
    await prisma.timetableOverride.deleteMany({
      where: {
        timetableId,
        date: dateOnly,
      },
    });
    return {
      timetableId,
      date: formatYmd(dateOnly),
      status: 'NORMAL',
      isTeacherAbsent: false,
      note: null,
    };
  }

  const override = await prisma.timetableOverride.upsert({
    where: {
      timetableId_date: {
        timetableId,
        date: dateOnly,
      },
    },
    create: {
      timetableId,
      date: dateOnly,
      status,
      note: note || null,
      markedByStaffId: staffId,
    },
    update: {
      status,
      note: note ?? null,
      markedByStaffId: staffId,
    },
  });

  return {
    ...override,
    isTeacherAbsent: override.status === 'TEACHER_ABSENT',
  };
}

export async function markStaffDayAbsent(staffId, { date, note }) {
  const dateOnly = toUtcDateOnly(date);
  if (!dateOnly) {
    throw new AppError('Invalid target date.', 400);
  }

  const dayOfWeek = getDayNameFromUtcDate(dateOnly);
  const { slots } = await getTeacherTimetableSlots(prisma, staffId);
  const daySlots = slots.filter(
    (s) => String(s.dayOfWeek || '').toUpperCase() === dayOfWeek
  );

  if (daySlots.length === 0) {
    throw new AppError(`You have no classes scheduled on ${dayOfWeek}.`, 400);
  }

  const updated = await prisma.$transaction(
    daySlots.map((slot) =>
      prisma.timetableOverride.upsert({
        where: {
          timetableId_date: {
            timetableId: slot.id,
            date: dateOnly,
          },
        },
        create: {
          timetableId: slot.id,
          date: dateOnly,
          status: 'TEACHER_ABSENT',
          note: note || 'Teacher Absent',
          markedByStaffId: staffId,
        },
        update: {
          status: 'TEACHER_ABSENT',
          note: note || 'Teacher Absent',
          markedByStaffId: staffId,
        },
      })
    )
  );

  return {
    count: updated.length,
    date: formatYmd(dateOnly),
    dayOfWeek,
  };
}

export async function clearStaffDayAbsent(staffId, { date }) {
  const dateOnly = toUtcDateOnly(date);
  if (!dateOnly) {
    throw new AppError('Invalid target date.', 400);
  }

  const dayOfWeek = getDayNameFromUtcDate(dateOnly);
  const { slots } = await getTeacherTimetableSlots(prisma, staffId);
  const slotIds = slots
    .filter((s) => String(s.dayOfWeek || '').toUpperCase() === dayOfWeek)
    .map((s) => s.id);

  if (slotIds.length === 0) {
    return { count: 0, date: formatYmd(dateOnly), dayOfWeek };
  }

  const deleted = await prisma.timetableOverride.deleteMany({
    where: {
      timetableId: { in: slotIds },
      date: dateOnly,
    },
  });

  return {
    count: deleted.count,
    date: formatYmd(dateOnly),
    dayOfWeek,
  };
}
