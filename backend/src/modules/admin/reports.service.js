import { prisma } from '../../config/prisma.js';
import {
  countWorkingDaysInMonth,
  getMonthBoundsUtc,
  roundMoney,
} from '../../utils/date.js';

export async function getAttendanceReport({ month, year, departmentId }) {
  const { start, end } = getMonthBoundsUtc(month, year);

  const empWhere = { isActive: true };
  if (departmentId) empWhere.departmentId = departmentId;

  const [employees, holidays] = await Promise.all([
    prisma.employee.findMany({
      where: empWhere,
      select: {
        id: true,
        staffId: true,
        firstName: true,
        lastName: true,
        employeeRole: true,
        department: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    }),
    prisma.holiday.findMany({
      where: {
        isOptional: false,
        date: { gte: start, lte: end },
      },
      select: { date: true },
    }),
  ]);

  const workingDays = countWorkingDaysInMonth(
    month,
    year,
    holidays.map((h) => h.date)
  );

  const empIds = employees.map((e) => e.id);
  const attendances = empIds.length
    ? await prisma.staffAttendance.findMany({
        where: {
          employeeId: { in: empIds },
          date: { gte: start, lte: end },
        },
        select: { employeeId: true, status: true },
      })
    : [];

  const countMap = new Map();
  for (const att of attendances) {
    const bucket = countMap.get(att.employeeId) || {
      present: 0,
      halfDay: 0,
      onLeave: 0,
      absent: 0,
    };
    if (att.status === 'PRESENT') bucket.present += 1;
    else if (att.status === 'HALF_DAY') bucket.halfDay += 1;
    else if (att.status === 'ON_LEAVE') bucket.onLeave += 1;
    else if (att.status === 'ABSENT') bucket.absent += 1;
    countMap.set(att.employeeId, bucket);
  }

  let totalPresent = 0;
  let totalHalfDay = 0;
  let totalOnLeave = 0;
  let totalAbsent = 0;
  let sumPercentages = 0;

  const rows = employees.map((emp) => {
    const counts = countMap.get(emp.id) || {
      present: 0,
      halfDay: 0,
      onLeave: 0,
      absent: 0,
    };

    totalPresent += counts.present;
    totalHalfDay += counts.halfDay;
    totalOnLeave += counts.onLeave;
    totalAbsent += counts.absent;

    const effectivePresent = counts.present + counts.halfDay * 0.5;
    const attendancePercentage =
      workingDays > 0
        ? Math.min(100, roundMoney((effectivePresent / workingDays) * 100))
        : 0;
    sumPercentages += attendancePercentage;

    return {
      employeeId: emp.id,
      staffId: emp.staffId,
      name: `${emp.firstName} ${emp.lastName}`,
      department: emp.department?.name || '—',
      employeeRole: emp.employeeRole,
      ...counts,
      attendancePercentage,
    };
  });

  const avgAttendancePercentage =
    rows.length > 0 ? roundMoney(sumPercentages / rows.length) : 0;

  return {
    month,
    year,
    workingDays,
    summary: {
      totalEmployees: rows.length,
      avgAttendancePercentage,
      totalPresent,
      totalHalfDay,
      totalOnLeave,
      totalAbsent,
    },
    rows,
  };
}

export async function getPayrollReport({ month, year }) {
  const payrolls = await prisma.payroll.findMany({
    where: { month, year },
    include: {
      employee: {
        select: {
          department: { select: { name: true } },
        },
      },
    },
  });

  let totalGross = 0;
  let totalDeductions = 0;
  let totalNet = 0;
  let paidCount = 0;
  let pendingCount = 0;

  const deptMap = new Map();

  for (const row of payrolls) {
    const gross = Number(row.grossSalary || 0);
    const deductions =
      Number(row.pfDeduction || 0) +
      Number(row.taxDeduction || 0) +
      Number(row.otherDeductions || 0);
    const net = Number(row.netSalary || 0);

    totalGross += gross;
    totalDeductions += deductions;
    totalNet += net;

    if (row.status === 'PAID') paidCount += 1;
    else pendingCount += 1;

    const deptName = row.employee?.department?.name || 'Unassigned';
    const existing = deptMap.get(deptName) || {
      department: deptName,
      employeeCount: 0,
      totalNet: 0,
    };
    existing.employeeCount += 1;
    existing.totalNet = roundMoney(existing.totalNet + net);
    deptMap.set(deptName, existing);
  }

  return {
    month,
    year,
    totals: {
      totalEmployees: payrolls.length,
      totalGross: roundMoney(totalGross),
      totalDeductions: roundMoney(totalDeductions),
      totalNet: roundMoney(totalNet),
      paidCount,
      pendingCount,
    },
    byDepartment: Array.from(deptMap.values()),
  };
}

export async function getLeavesReport({ year }) {
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year, 11, 31));

  const leaves = await prisma.staffLeave.findMany({
    where: {
      fromDate: { lte: yearEnd },
      toDate: { gte: yearStart },
    },
    select: {
      status: true,
      leaveType: true,
      totalDays: true,
    },
  });

  const byStatus = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
  const typeMap = new Map();

  for (const item of leaves) {
    if (byStatus[item.status] !== undefined) {
      byStatus[item.status] += 1;
    }
    const existing = typeMap.get(item.leaveType) || {
      leaveType: item.leaveType,
      count: 0,
      totalDays: 0,
    };
    existing.count += 1;
    existing.totalDays += Number(item.totalDays || 0);
    typeMap.set(item.leaveType, existing);
  }

  return {
    year,
    totalRequests: leaves.length,
    byStatus,
    byLeaveType: Array.from(typeMap.values()),
  };
}
