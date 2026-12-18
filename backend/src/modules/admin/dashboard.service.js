import { prisma } from '../../config/prisma.js';
import { signOptionalObjectUrl } from '../payments/payment.service.js';

const MONTH_ABBR = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const EARLY_CLASS_ORDER = {
  NURSERY: -4,
  PRE_NURSERY: -5,
  LKG: -3,
  UKG: -2,
  KG: -1,
  PREP: -1,
};

function toUtcDateKey(dateValue) {
  return new Date(dateValue).toISOString().slice(0, 10);
}

function formatShortDateLabel(utcDate) {
  const d = new Date(utcDate);
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTH_ABBR[d.getUTCMonth()]}`;
}

function round2(num) {
  return Math.round((Number(num) || 0) * 100) / 100;
}

function classSortCompare(a, b) {
  const parse = (raw) => {
    const upper = String(raw || '').trim().toUpperCase();
    if (EARLY_CLASS_ORDER[upper] !== undefined) {
      return [0, EARLY_CLASS_ORDER[upper], upper];
    }
    const match = upper.match(/\d+/);
    if (match) {
      return [1, Number(match[0]), upper];
    }
    return [2, 0, upper];
  };
  const pa = parse(a.className);
  const pb = parse(b.className);
  if (pa[0] !== pb[0]) return pa[0] - pb[0];
  if (pa[1] !== pb[1]) return pa[1] - pb[1];
  return pa[2].localeCompare(pb[2]);
}

function getLastNMonthPairs(count = 6, refDate = new Date()) {
  const pairs = [];
  let y = refDate.getUTCFullYear();
  let m = refDate.getUTCMonth() + 1;
  for (let i = 0; i < count; i += 1) {
    pairs.unshift({
      month: m,
      year: y,
      monthLabel: `${MONTH_ABBR[m - 1]} '${String(y).slice(-2)}`,
    });
    m -= 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
  }
  return pairs;
}

export async function getAdminDashboardMetrics() {
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const sevenDaysAgoUtc = new Date(todayUtc.getTime() - 6 * 24 * 60 * 60 * 1000);
  const todayKey = toUtcDateKey(todayUtc);
  const last6Months = getLastNMonthPairs(6, now);

  const [
    totalEmployees,
    activeEmployees,
    totalStudents,
    activeStudents,
    totalDepartments,
    upcomingHolidaysCount,
    feeVerifications,
    pendingStudentLeaves,
    pendingStaffLeaves,
    scholarshipCancellations,
    openTicketsCount,
    transportEnrolledCount,
    upcomingExamsCount,
    happeningsCount,
    feeRows,
    activeStudentsByClassRows,
    activeEmployeesList,
    staffAttendanceLast7DaysRows,
    studentAttendanceLast7DaysRows,
    payrollGroupRows,
    recentHappeningsRaw,
    upcomingHolidays,
    schoolProfile,
  ] = await Promise.all([
    prisma.employee.count(),
    prisma.employee.count({ where: { isActive: true } }),
    prisma.student.count(),
    prisma.student.count({ where: { isActive: true } }),
    prisma.department.count({ where: { isActive: true } }),
    prisma.holiday.count({ where: { date: { gte: todayUtc } } }),
    prisma.feePayment.count({ where: { status: 'PENDING' } }),
    prisma.studentLeave.count({ where: { status: 'PENDING' } }),
    prisma.staffLeave.count({ where: { status: 'PENDING' } }),
    prisma.studentScholarship.count({
      where: {
        cancellationRequested: true,
        applicationStatus: { not: 'CANCELLED' },
      },
    }),
    prisma.supportTicket.count({
      where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
    }),
    prisma.studentTransport.count({ where: { status: 'ACTIVE' } }),
    prisma.examSchedule.count({ where: { examDate: { gte: todayUtc } } }),
    prisma.happening.count({ where: { isPublished: true } }),
    prisma.feeRecord.findMany({
      select: {
        totalAmount: true,
        paidAmount: true,
        scholarshipDiscount: true,
      },
    }),
    prisma.student.groupBy({
      by: ['className'],
      where: { isActive: true },
      _count: { _all: true },
    }),
    prisma.employee.findMany({
      where: { isActive: true },
      select: {
        employeeRole: true,
        department: { select: { name: true } },
      },
    }),
    prisma.staffAttendance.groupBy({
      by: ['date', 'status'],
      where: {
        date: { gte: sevenDaysAgoUtc, lte: todayUtc },
      },
      _count: { _all: true },
    }),
    prisma.studentAttendance.groupBy({
      by: ['date', 'status'],
      where: {
        date: { gte: sevenDaysAgoUtc, lte: todayUtc },
      },
      _count: { _all: true },
    }),
    prisma.payroll.groupBy({
      by: ['year', 'month'],
      where: {
        OR: last6Months.map((p) => ({ year: p.year, month: p.month })),
      },
      _sum: { netSalary: true },
      _count: { _all: true },
    }),
    prisma.happening.findMany({
      orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
      take: 4,
    }),
    prisma.holiday.findMany({
      where: { date: { gte: todayUtc } },
      orderBy: { date: 'asc' },
      take: 5,
    }),
    prisma.schoolProfile.findFirst({
      select: {
        schoolName: true,
        academicYear: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  // Financial aggregations
  let totalFeeCollected = 0;
  let totalFeePending = 0;
  let totalScholarshipGiven = 0;
  for (const r of feeRows) {
    const total = Number(r.totalAmount || 0);
    const paid = Number(r.paidAmount || 0);
    const disc = Number(r.scholarshipDiscount || 0);
    totalFeeCollected += paid;
    totalFeePending += Math.max(0, total - paid);
    totalScholarshipGiven += disc;
  }
  totalFeeCollected = round2(totalFeeCollected);
  totalFeePending = round2(totalFeePending);
  totalScholarshipGiven = round2(totalScholarshipGiven);

  const feeBreakdownPie = [
    { name: 'Collected', value: totalFeeCollected },
    { name: 'Pending Balance', value: totalFeePending },
    { name: 'Scholarship Concession', value: totalScholarshipGiven },
  ];

  // Active students by class (normalized & sorted naturally)
  const classBuckets = new Map();
  for (const row of activeStudentsByClassRows) {
    const label = String(row.className || 'Unassigned').trim() || 'Unassigned';
    classBuckets.set(label, (classBuckets.get(label) || 0) + (row._count?._all || 0));
  }
  const studentsByClassBar = Array.from(classBuckets.entries())
    .map(([className, count]) => ({ className, count }))
    .sort(classSortCompare);

  // Active staff breakdown by department / role
  const staffBuckets = new Map();
  const deptCounts = new Map();
  const roleCounts = new Map();
  for (const emp of activeEmployeesList) {
    const label = emp.department?.name || emp.employeeRole || 'Faculty';
    staffBuckets.set(label, (staffBuckets.get(label) || 0) + 1);
    const deptName = emp.department?.name || 'Unassigned';
    deptCounts.set(deptName, (deptCounts.get(deptName) || 0) + 1);
    roleCounts.set(emp.employeeRole, (roleCounts.get(emp.employeeRole) || 0) + 1);
  }
  const staffByRoleOrDeptPie = Array.from(staffBuckets.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // 7-Day Student Attendance Trend
  const studentDayMap = new Map();
  const staffDayMap = new Map();
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(sevenDaysAgoUtc.getTime() + i * 24 * 60 * 60 * 1000);
    const key = toUtcDateKey(d);
    const label = formatShortDateLabel(d);
    studentDayMap.set(key, {
      date: key,
      label,
      present: 0,
      absent: 0,
      onLeave: 0,
    });
    staffDayMap.set(key, {
      date: key,
      label,
      present: 0,
      absent: 0,
      onLeave: 0,
    });
  }

  for (const row of studentAttendanceLast7DaysRows) {
    const key = toUtcDateKey(row.date);
    const bucket = studentDayMap.get(key);
    if (!bucket) continue;
    const cnt = row._count?._all || 0;
    if (row.status === 'PRESENT' || row.status === 'HALF_DAY') bucket.present += cnt;
    else if (row.status === 'ABSENT') bucket.absent += cnt;
    else if (row.status === 'ON_LEAVE') bucket.onLeave += cnt;
  }

  for (const row of staffAttendanceLast7DaysRows) {
    const key = toUtcDateKey(row.date);
    const bucket = staffDayMap.get(key);
    if (!bucket) continue;
    const cnt = row._count?._all || 0;
    if (row.status === 'PRESENT' || row.status === 'HALF_DAY') bucket.present += cnt;
    else if (row.status === 'ABSENT') bucket.absent += cnt;
    else if (row.status === 'ON_LEAVE') bucket.onLeave += cnt;
  }

  const todayStaffBucket = staffDayMap.get(todayKey) || { present: 0, absent: 0 };

  // Monthly Payroll (last 6 months)
  const payrollMap = new Map(
    payrollGroupRows.map((p) => [`${p.year}-${p.month}`, p])
  );
  const monthlyPayrollBar = last6Months.map((item) => {
    const match = payrollMap.get(`${item.year}-${item.month}`);
    return {
      month: item.month,
      year: item.year,
      monthLabel: item.monthLabel,
      totalNet: round2(Number(match?._sum?.netSalary || 0)),
      employeeCount: match?._count?._all || 0,
    };
  });

  // Recent Happenings with signed URLs
  const recentHappenings = await Promise.all(
    recentHappeningsRaw.map(async (item) => ({
      id: item.id,
      title: item.title,
      description: item.description,
      category: item.category,
      mediaType: item.mediaType,
      mediaUrl: await signOptionalObjectUrl(item.mediaKey, 300),
      eventDate: item.eventDate,
      isPublished: item.isPublished,
      postedByRole: item.postedByRole || 'ADMIN',
      postedByName: item.postedByName || 'School Administration',
    }))
  );

  const pendingApprovalsCount =
    feeVerifications +
    pendingStudentLeaves +
    pendingStaffLeaves +
    scholarshipCancellations +
    openTicketsCount;

  const kpis = {
    totalStudents,
    activeStudents,
    totalTeachers: totalEmployees,
    activeTeachers: activeEmployees,
    totalFeeCollected,
    totalFeePending,
    totalScholarshipGiven,
    pendingApprovalsCount,
    transportEnrolledCount,
    upcomingExamsCount,
    happeningsCount,
  };

  const pendingSummary = {
    feeVerifications,
    scholarshipCancellations,
    studentLeaves: pendingStudentLeaves,
    staffLeaves: pendingStaffLeaves,
    openTickets: openTicketsCount,
  };

  return {
    schoolInfo: schoolProfile || null,
    kpis,
    pendingSummary,
    feeBreakdownPie,
    studentsByClassBar,
    staffByRoleOrDeptPie,
    studentAttendanceLast7Days: Array.from(studentDayMap.values()),
    monthlyPayrollBar,
    recentHappenings,
    upcomingHolidays,
    // Backward-compatible summary fields consumed by mobile AdminOverviewScreen
    stats: {
      totalEmployees,
      activeEmployees,
      totalDepartments,
      totalStudents: activeStudents,
      upcomingHolidaysCount,
      pendingLeavesCount: pendingStaffLeaves + pendingStudentLeaves,
      openTicketsCount,
      todayPresentStaff: todayStaffBucket.present,
      todayAbsentStaff: todayStaffBucket.absent,
      pendingApprovalsCount,
    },
    employeeByDepartment: Array.from(deptCounts.entries()).map(([department, count]) => ({
      department,
      count,
    })),
    employeeByRole: Array.from(roleCounts.entries()).map(([role, count]) => ({
      role,
      count,
    })),
    attendanceSummaryLast7Days: Array.from(staffDayMap.values()),
  };
}
