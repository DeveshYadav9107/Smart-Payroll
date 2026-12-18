import { getTodayUtcDate, toUtcDateOnly } from './date.js';
import {
  buildClassSectionPrismaOr,
  isSameClassSection,
  normalizeClassSection,
} from './classSection.js';

export const WEEKDAY_NAMES = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

export const SCHOOL_DAYS = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

function normName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function getDayNameFromUtcDate(utcDate) {
  if (!utcDate) return 'MONDAY';
  return WEEKDAY_NAMES[utcDate.getUTCDay()] || 'MONDAY';
}

/**
 * Returns YYYY-MM-DD -> Date (UTC midnight) for all days (Mon-Sat) of the week containing referenceDate.
 */
export function getCurrentWeekDayDatesUtc(referenceDate = getTodayUtcDate()) {
  const ref = toUtcDateOnly(referenceDate) || getTodayUtcDate();
  const jsDay = ref.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;

  const map = {};
  for (let i = 0; i < SCHOOL_DAYS.length; i += 1) {
    const d = new Date(ref);
    d.setUTCDate(ref.getUTCDate() + offsetToMonday + i);
    map[SCHOOL_DAYS[i]] = d;
  }
  return map;
}

/**
 * Fetches all Timetable slots belonging to an active employee.
 * Supports slots explicitly bound via employeeId, plus safe exact-name fallback
 * ONLY for legacy slots where employeeId is null.
 */
export async function getTeacherTimetableSlots(prismaClient, employeeId) {
  const employee = await prismaClient.employee.findUnique({
    where: { id: employeeId },
    select: { id: true, firstName: true, lastName: true, isActive: true },
  });

  if (!employee || !employee.isActive) {
    return { employee: null, slots: [] };
  }

  const fullNameNorm = normName(`${employee.firstName} ${employee.lastName}`);

  const candidateSlots = await prismaClient.timetable.findMany({
    where: {
      OR: [{ employeeId }, { employeeId: null }],
    },
    orderBy: [{ dayOfWeek: 'asc' }, { periodNumber: 'asc' }, { className: 'asc' }],
  });

  const slots = candidateSlots.filter((slot) => {
    if (slot.employeeId === employeeId) return true;
    if (slot.employeeId === null && slot.teacherName) {
      return normName(slot.teacherName) === fullNameNorm;
    }
    return false;
  });

  return { employee, slots };
}

export function isSlotOwnedByEmployee(slot, employee) {
  if (!slot || !employee) return false;
  if (slot.employeeId) return slot.employeeId === employee.id;
  if (slot.teacherName) {
    const fullNameNorm = normName(`${employee.firstName} ${employee.lastName}`);
    return normName(slot.teacherName) === fullNameNorm;
  }
  return false;
}

/**
 * Strict backend check: verifies whether employeeId is the Period-1 teacher
 * for (className, section) on targetDate's weekday.
 */
export async function isFirstPeriodTeacherForClass(
  prismaClient,
  employeeId,
  className,
  section,
  targetDate
) {
  const dateOnly = toUtcDateOnly(targetDate);
  if (!dateOnly) {
    return { authorized: false, slot: null, dayOfWeek: null, dateOnly: null };
  }

  const dayOfWeek = getDayNameFromUtcDate(dateOnly);
  const { slots } = await getTeacherTimetableSlots(prismaClient, employeeId);

  const match = slots.find(
    (slot) =>
      Number(slot.periodNumber) === 1 &&
      String(slot.dayOfWeek || '').toUpperCase() === dayOfWeek &&
      isSameClassSection(slot, { className, section })
  );

  return {
    authorized: Boolean(match),
    slot: match || null,
    dayOfWeek,
    dateOnly,
  };
}

export function enrichSlotWithOverride(slot, override) {
  const status = override?.status || 'NORMAL';
  return {
    ...slot,
    overrideId: override?.id || null,
    overrideStatus: status,
    isTeacherAbsent: status === 'TEACHER_ABSENT',
    overrideNote: override?.note || null,
  };
}

export async function findStudentsForClassSection(prismaClient, target, select) {
  const safeSelect = select
    ? { ...select, className: true, section: true }
    : undefined;

  const candidates = await prismaClient.student.findMany({
    where: {
      isActive: true,
      OR: buildClassSectionPrismaOr([target]),
    },
    ...(safeSelect ? { select: safeSelect } : {}),
    orderBy: [{ rollNumber: 'asc' }, { firstName: 'asc' }],
  });

  return candidates.filter((stu) => isSameClassSection(stu, target));
}

export function deduplicateFirstPeriodClasses(slots) {
  const seen = new Map();
  for (const s of slots) {
    const key = normalizeClassSection(s.className, s.section).key;
    if (!seen.has(key)) {
      seen.set(key, s);
    }
  }
  return Array.from(seen.values());
}
