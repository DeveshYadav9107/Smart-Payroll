import cron from 'node-cron';
import { prisma } from '../config/prisma.js';
import { getTodayUtcDate, toUtcDateKey, toUtcDateOnly } from '../utils/date.js';

let scheduledTask = null;

/**
 * Populates missing StaffAttendance entries for a target UTC date:
 * 1) Non-optional Holiday -> HOLIDAY
 * 2) Approved StaffLeave covering targetDate -> ON_LEAVE
 * 3) Non-Sunday without attendance -> ABSENT
 */
export async function runDailyAttendanceJob(targetDateInput = null) {
  const targetDate = targetDateInput ? toUtcDateOnly(targetDateInput) : getTodayUtcDate();
  if (!targetDate) {
    throw new Error('Invalid target date provided for daily attendance scheduler.');
  }

  const isSunday = targetDate.getUTCDay() === 0;

  const [activeEmployees, existingAttendances, nonOptionalHoliday, approvedLeaves] =
    await Promise.all([
      prisma.employee.findMany({
        where: { isActive: true },
        select: { id: true },
      }),
      prisma.staffAttendance.findMany({
        where: { date: targetDate },
        select: { employeeId: true },
      }),
      prisma.holiday.findFirst({
        where: {
          date: targetDate,
          isOptional: false,
        },
      }),
      prisma.staffLeave.findMany({
        where: {
          status: 'APPROVED',
          fromDate: { lte: targetDate },
          toDate: { gte: targetDate },
        },
        select: { employeeId: true },
      }),
    ]);

  const markedEmployeeIds = new Set(existingAttendances.map((a) => a.employeeId));
  const onLeaveEmployeeIds = new Set(approvedLeaves.map((l) => l.employeeId));

  const recordsToCreate = [];
  let holidayMarked = 0;
  let leaveMarked = 0;
  let absentMarked = 0;

  for (const emp of activeEmployees) {
    if (markedEmployeeIds.has(emp.id)) continue;

    if (nonOptionalHoliday) {
      recordsToCreate.push({
        employeeId: emp.id,
        date: targetDate,
        status: 'HOLIDAY',
        remarks: `Auto-marked holiday: ${nonOptionalHoliday.title}`,
      });
      holidayMarked += 1;
    } else if (onLeaveEmployeeIds.has(emp.id)) {
      recordsToCreate.push({
        employeeId: emp.id,
        date: targetDate,
        status: 'ON_LEAVE',
        remarks: 'Auto-marked from approved leave',
      });
      leaveMarked += 1;
    } else if (!isSunday) {
      recordsToCreate.push({
        employeeId: emp.id,
        date: targetDate,
        status: 'ABSENT',
        remarks: 'Auto-marked absent (no punch recorded)',
      });
      absentMarked += 1;
    }
  }

  if (recordsToCreate.length > 0) {
    await prisma.staffAttendance.createMany({
      data: recordsToCreate,
      skipDuplicates: true,
    });
  }

  return {
    date: toUtcDateKey(targetDate),
    isSunday,
    holidayTitle: nonOptionalHoliday?.title || null,
    totalActiveEmployees: activeEmployees.length,
    alreadyMarkedCount: markedEmployeeIds.size,
    createdCount: recordsToCreate.length,
    breakdown: {
      holidayMarked,
      leaveMarked,
      absentMarked,
    },
  };
}

/**
 * Starts the daily 23:55 cron job for automated attendance reconciliation.
 */
export function startAttendanceScheduler() {
  if (scheduledTask) return scheduledTask;

  scheduledTask = cron.schedule('55 23 * * *', async () => {
    try {
      const summary = await runDailyAttendanceJob();
      console.log('[Scheduler] Daily attendance job completed:', summary);
    } catch (err) {
      console.error('[Scheduler Error - Daily Attendance]', err.message);
    }
  });

  console.log('[Scheduler] Daily staff attendance cron job scheduled (23:55 daily).');
  return scheduledTask;
}

export function stopAttendanceScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
