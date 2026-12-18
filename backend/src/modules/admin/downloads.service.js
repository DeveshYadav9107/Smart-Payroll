import { prisma } from '../../config/prisma.js';
import { buildCsvString } from '../../utils/csv.js';
import { getMonthBoundsUtc, toUtcDateKey } from '../../utils/date.js';

export async function generateEmployeesCsv() {
  const employees = await prisma.employee.findMany({
    include: {
      department: { select: { name: true, code: true } },
    },
    orderBy: { staffId: 'asc' },
  });

  const headers = [
    'Staff ID',
    'First Name',
    'Last Name',
    'Email',
    'Phone',
    'Department',
    'Role',
    'Designation',
    'Date of Joining',
    'Base Salary',
    'HRA',
    'Allowances',
    'PF Deduction',
    'Tax Deduction',
    'Verified',
    'Active',
  ];

  const rows = employees.map((e) => [
    e.staffId,
    e.firstName,
    e.lastName,
    e.email,
    e.phone || '',
    e.department?.name || '',
    e.employeeRole,
    e.designation || '',
    toUtcDateKey(e.dateOfJoining),
    Number(e.baseSalary || 0).toFixed(2),
    Number(e.hra || 0).toFixed(2),
    Number(e.allowances || 0).toFixed(2),
    Number(e.pfDeduction || 0).toFixed(2),
    Number(e.taxDeduction || 0).toFixed(2),
    e.isVerified ? 'Yes' : 'No',
    e.isActive ? 'Active' : 'Inactive',
  ]);

  return buildCsvString(headers, rows);
}

export async function generateAttendanceCsv({ month, year }) {
  const { start, end } = getMonthBoundsUtc(month, year);

  const records = await prisma.staffAttendance.findMany({
    where: {
      date: { gte: start, lte: end },
    },
    include: {
      employee: {
        select: {
          staffId: true,
          firstName: true,
          lastName: true,
          department: { select: { name: true } },
        },
      },
    },
    orderBy: [{ date: 'asc' }, { employee: { staffId: 'asc' } }],
  });

  const headers = [
    'Date',
    'Staff ID',
    'Employee Name',
    'Department',
    'Status',
    'Punch In',
    'Punch Out',
    'Work Hours',
    'Remarks',
  ];

  const rows = records.map((r) => [
    toUtcDateKey(r.date),
    r.employee?.staffId || '',
    r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : '',
    r.employee?.department?.name || '',
    r.status,
    r.punchInTime ? new Date(r.punchInTime).toISOString() : '',
    r.punchOutTime ? new Date(r.punchOutTime).toISOString() : '',
    r.workHours !== null && r.workHours !== undefined ? Number(r.workHours).toFixed(2) : '',
    r.remarks || '',
  ]);

  return buildCsvString(headers, rows);
}

export async function generatePayrollCsv({ month, year }) {
  const records = await prisma.payroll.findMany({
    where: { month, year },
    include: {
      employee: {
        select: {
          staffId: true,
          firstName: true,
          lastName: true,
          department: { select: { name: true } },
        },
      },
    },
    orderBy: { payslipNumber: 'asc' },
  });

  const headers = [
    'Payslip Number',
    'Month',
    'Year',
    'Staff ID',
    'Employee Name',
    'Department',
    'Working Days',
    'Present Days',
    'Leave Days',
    'Absent Days',
    'Basic Salary',
    'HRA',
    'Allowances',
    'Gross Salary',
    'PF Deduction',
    'Tax Deduction',
    'Other Deductions',
    'Net Salary',
    'Status',
    'Paid At',
  ];

  const rows = records.map((p) => [
    p.payslipNumber,
    p.month,
    p.year,
    p.employee?.staffId || '',
    p.employee ? `${p.employee.firstName} ${p.employee.lastName}` : '',
    p.employee?.department?.name || '',
    p.workingDays,
    p.presentDays,
    p.leaveDays,
    p.absentDays,
    Number(p.basicSalary || 0).toFixed(2),
    Number(p.hra || 0).toFixed(2),
    Number(p.allowances || 0).toFixed(2),
    Number(p.grossSalary || 0).toFixed(2),
    Number(p.pfDeduction || 0).toFixed(2),
    Number(p.taxDeduction || 0).toFixed(2),
    Number(p.otherDeductions || 0).toFixed(2),
    Number(p.netSalary || 0).toFixed(2),
    p.status,
    p.paidAt ? new Date(p.paidAt).toISOString() : '',
  ]);

  return buildCsvString(headers, rows);
}

export async function generateLeavesCsv({ year }) {
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year, 11, 31));

  const leaves = await prisma.staffLeave.findMany({
    where: {
      fromDate: { lte: yearEnd },
      toDate: { gte: yearStart },
    },
    include: {
      employee: {
        select: {
          staffId: true,
          firstName: true,
          lastName: true,
          department: { select: { name: true } },
        },
      },
    },
    orderBy: { fromDate: 'desc' },
  });

  const headers = [
    'Staff ID',
    'Employee Name',
    'Department',
    'Leave Type',
    'From Date',
    'To Date',
    'Total Days',
    'Status',
    'Reason',
    'Admin Remarks',
  ];

  const rows = leaves.map((l) => [
    l.employee?.staffId || '',
    l.employee ? `${l.employee.firstName} ${l.employee.lastName}` : '',
    l.employee?.department?.name || '',
    l.leaveType,
    toUtcDateKey(l.fromDate),
    toUtcDateKey(l.toDate),
    l.totalDays,
    l.status,
    l.reason,
    l.adminRemarks || '',
  ]);

  return buildCsvString(headers, rows);
}

export async function generateStudentsCsv() {
  const students = await prisma.student.findMany({
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { rollNumber: 'asc' }],
  });

  const headers = [
    'Student Code',
    'Roll Number',
    'First Name',
    'Last Name',
    'Class',
    'Section',
    'Academic Year',
    'Email',
    'Phone',
    'Guardian Name',
    'Guardian Phone',
    'Status',
  ];

  const rows = students.map((s) => [
    s.studentCode,
    s.rollNumber,
    s.firstName,
    s.lastName,
    s.className,
    s.section,
    s.academicYear || '',
    s.email,
    s.phone || '',
    s.guardianName || '',
    s.guardianPhone || '',
    s.isActive ? 'Active' : 'Inactive',
  ]);

  return buildCsvString(headers, rows);
}
