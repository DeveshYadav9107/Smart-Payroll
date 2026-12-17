import { prisma } from '../../config/prisma.js';

function toUtcDateKey(dateValue) {
  return new Date(dateValue).toISOString().slice(0, 10);
}

export async function getAdminDashboardMetrics() {
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const sevenDaysAgoUtc = new Date(todayUtc.getTime() - 6 * 24 * 60 * 60 * 1000);
  const todayKey = toUtcDateKey(todayUtc);

  const [
    totalEmployees,
    activeEmployees,
    totalDepartments,
    totalStudents,
    upcomingHolidaysCount,
    pendingStaffLeaves,
    pendingStudentLeaves,
    openTicketsCount,
    departmentsWithCounts,
    roleGroups,
    attendanceLast7DaysRows,
    upcomingHolidays,
  ] = await Promise.all([
    prisma.employee.count(),
    prisma.employee.count({ where: { isActive: true } }),
    prisma.department.count({ where: { isActive: true } }),
    prisma.student.count({ where: { isActive: true } }),
    prisma.holiday.count({ where: { date: { gte: todayUtc } } }),
    prisma.staffLeave.count({ where: { status: 'PENDING' } }),
    prisma.studentLeave.count({ where: { status: 'PENDING' } }),
    prisma.supportTicket.count({
      where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
    }),
    prisma.department.findMany({
      select: {
        name: true,
        _count: { select: { employees: true } },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.employee.groupBy({
      by: ['employeeRole'],
      _count: { _all: true },
    }),
    prisma.staffAttendance.groupBy({
      by: ['date', 'status'],
      where: {
        date: {
          gte: sevenDaysAgoUtc,
          lte: todayUtc,
        },
      },
      _count: { _all: true },
    }),
    prisma.holiday.findMany({
      where: { date: { gte: todayUtc } },
      orderBy: { date: 'asc' },
      take: 5,
    }),
  ]);

  const dayMap = new Map();
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(sevenDaysAgoUtc.getTime() + i * 24 * 60 * 60 * 1000);
    const key = toUtcDateKey(d);
    dayMap.set(key, {
      date: key,
      present: 0,
      absent: 0,
      onLeave: 0,
    });
  }

  for (const row of attendanceLast7DaysRows) {
    const key = toUtcDateKey(row.date);
    const bucket = dayMap.get(key);
    if (!bucket) continue;
    const count = row._count._all;
    if (row.status === 'PRESENT' || row.status === 'HALF_DAY') {
      bucket.present += count;
    } else if (row.status === 'ABSENT') {
      bucket.absent += count;
    } else if (row.status === 'ON_LEAVE') {
      bucket.onLeave += count;
    }
  }

  const todayBucket = dayMap.get(todayKey) || { present: 0, absent: 0 };

  return {
    stats: {
      totalEmployees,
      activeEmployees,
      totalDepartments,
      totalStudents,
      upcomingHolidaysCount,
      pendingLeavesCount: pendingStaffLeaves + pendingStudentLeaves,
      openTicketsCount,
      todayPresentStaff: todayBucket.present,
      todayAbsentStaff: todayBucket.absent,
    },
    employeeByDepartment: departmentsWithCounts.map((dept) => ({
      department: dept.name,
      count: dept._count.employees,
    })),
    employeeByRole: roleGroups.map((group) => ({
      role: group.employeeRole,
      count: group._count._all,
    })),
    attendanceSummaryLast7Days: Array.from(dayMap.values()),
    upcomingHolidays,
  };
}
