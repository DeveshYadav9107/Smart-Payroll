import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import {
  countWorkingDaysInMonth,
  getMonthBoundsUtc,
  roundMoney,
} from '../../utils/date.js';
import { generateNextNumber } from '../../utils/numberSeries.js';
import {
  buildPayslipReceiptPayload,
  serializePayrollRecord,
} from './receipt.helper.js';

export async function listPayrollRecords({
  month,
  year,
  status,
  departmentId,
  search,
}) {
  const where = {};

  if (month) where.month = month;
  if (year) where.year = year;
  if (status) where.status = status;

  const employeeFilter = {};
  if (departmentId) employeeFilter.departmentId = departmentId;
  if (search) {
    employeeFilter.OR = [
      { staffId: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (Object.keys(employeeFilter).length > 0) {
    where.employee = employeeFilter;
  }

  const records = await prisma.payroll.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          email: true,
          designation: true,
          employeeRole: true,
          dateOfJoining: true,
          department: { select: { id: true, name: true, code: true } },
        },
      },
    },
    orderBy: [{ year: 'desc' }, { month: 'desc' }, { createdAt: 'desc' }],
  });

  return records.map(serializePayrollRecord);
}

export async function generatePayroll({ month, year, employeeId }) {
  const { start: monthStart, end: monthEnd } = getMonthBoundsUtc(month, year);

  const employeeWhere = { isActive: true };
  if (employeeId) {
    employeeWhere.id = employeeId;
  }

  const [employees, holidays, existingPayrolls, payrollSeries] = await Promise.all([
    prisma.employee.findMany({
      where: employeeWhere,
      include: {
        department: { select: { id: true, name: true, code: true } },
      },
    }),
    prisma.holiday.findMany({
      where: {
        isOptional: false,
        date: { gte: monthStart, lte: monthEnd },
      },
      select: { date: true },
    }),
    prisma.payroll.findMany({
      where: { month, year },
      select: { employeeId: true },
    }),
    prisma.numberSeries.findUnique({
      where: { moduleName: 'PAYROLL' },
      select: { isActive: true },
    }),
  ]);

  if (employeeId && employees.length === 0) {
    throw new AppError('Active employee not found for payroll generation.', 404);
  }

  const existingEmpIds = new Set(existingPayrolls.map((p) => p.employeeId));
  const targetEmployees = employees.filter((e) => !existingEmpIds.has(e.id));
  const skippedCount = employees.length - targetEmployees.length;

  if (targetEmployees.length === 0) {
    return {
      generatedCount: 0,
      skippedCount,
      records: [],
    };
  }

  const workingDays = countWorkingDaysInMonth(
    month,
    year,
    holidays.map((h) => h.date)
  );

  const attendances = await prisma.staffAttendance.findMany({
    where: {
      employeeId: { in: targetEmployees.map((e) => e.id) },
      date: { gte: monthStart, lte: monthEnd },
    },
    select: {
      employeeId: true,
      status: true,
    },
  });

  const attMap = new Map();
  for (const att of attendances) {
    const bucket = attMap.get(att.employeeId) || {
      fullPresent: 0,
      halfDays: 0,
      leaveDays: 0,
      absentDays: 0,
    };
    if (att.status === 'PRESENT') bucket.fullPresent += 1;
    else if (att.status === 'HALF_DAY') bucket.halfDays += 1;
    else if (att.status === 'ON_LEAVE') bucket.leaveDays += 1;
    else if (att.status === 'ABSENT') bucket.absentDays += 1;
    attMap.set(att.employeeId, bucket);
  }

  const usePayrollSeries = Boolean(payrollSeries?.isActive);
  const monthStr = String(month).padStart(2, '0');

  const createdRecords = await prisma.$transaction(async (tx) => {
    const created = [];

    for (const emp of targetEmployees) {
      const counts = attMap.get(emp.id) || {
        fullPresent: 0,
        halfDays: 0,
        leaveDays: 0,
        absentDays: 0,
      };

      const presentDays = roundMoney(counts.fullPresent + counts.halfDays * 0.5);
      const leaveDays = counts.leaveDays;
      const absentDays = counts.absentDays;

      const basicSalary = roundMoney(emp.baseSalary);
      const hra = roundMoney(emp.hra);
      const allowances = roundMoney(emp.allowances);
      const pfDeduction = roundMoney(emp.pfDeduction);
      const taxDeduction = roundMoney(emp.taxDeduction);

      const grossSalary = roundMoney(basicSalary + hra + allowances);
      const perDayBase = grossSalary / Math.max(workingDays, 1);
      const absenceDeduction = roundMoney((absentDays + counts.halfDays * 0.5) * perDayBase);
      const otherDeductions = absenceDeduction;
      const netSalary = Math.max(
        0,
        roundMoney(grossSalary - pfDeduction - taxDeduction - otherDeductions)
      );

      const payslipNumber = usePayrollSeries
        ? await generateNextNumber(tx, 'PAYROLL')
        : `PAY-${year}${monthStr}-${emp.staffId}`;

      const row = await tx.payroll.create({
        data: {
          employeeId: emp.id,
          month,
          year,
          workingDays,
          presentDays,
          leaveDays,
          absentDays,
          basicSalary,
          hra,
          allowances,
          grossSalary,
          pfDeduction,
          taxDeduction,
          otherDeductions,
          netSalary,
          status: 'DRAFT',
          payslipNumber,
        },
        include: {
          employee: {
            select: {
              id: true,
              staffId: true,
              firstName: true,
              lastName: true,
              email: true,
              designation: true,
              employeeRole: true,
              dateOfJoining: true,
              department: { select: { id: true, name: true, code: true } },
            },
          },
        },
      });

      created.push(serializePayrollRecord(row));
    }

    return created;
  });

  return {
    generatedCount: createdRecords.length,
    skippedCount,
    records: createdRecords,
  };
}

export async function updatePayrollAmounts(
  id,
  { allowances, pfDeduction, taxDeduction, otherDeductions }
) {
  const existing = await prisma.payroll.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Payroll record not found.', 404);
  }

  if (existing.status === 'PAID') {
    throw new AppError('Paid payroll records cannot be edited.', 400);
  }

  const basicSalary = roundMoney(existing.basicSalary);
  const hra = roundMoney(existing.hra);
  const nextAllowances = roundMoney(allowances);
  const nextPf = roundMoney(pfDeduction);
  const nextTax = roundMoney(taxDeduction);
  const nextOther = roundMoney(otherDeductions);

  const grossSalary = roundMoney(basicSalary + hra + nextAllowances);
  const netSalary = Math.max(
    0,
    roundMoney(grossSalary - nextPf - nextTax - nextOther)
  );

  const updated = await prisma.payroll.update({
    where: { id },
    data: {
      allowances: nextAllowances,
      grossSalary,
      pfDeduction: nextPf,
      taxDeduction: nextTax,
      otherDeductions: nextOther,
      netSalary,
    },
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          email: true,
          designation: true,
          employeeRole: true,
          dateOfJoining: true,
          department: { select: { id: true, name: true, code: true } },
        },
      },
    },
  });

  return serializePayrollRecord(updated);
}

export async function updatePayrollStatus(id, status) {
  const existing = await prisma.payroll.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Payroll record not found.', 404);
  }

  const updated = await prisma.payroll.update({
    where: { id },
    data: {
      status,
      paidAt: status === 'PAID' ? existing.paidAt || new Date() : null,
    },
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          email: true,
          designation: true,
          employeeRole: true,
          dateOfJoining: true,
          department: { select: { id: true, name: true, code: true } },
        },
      },
    },
  });

  return serializePayrollRecord(updated);
}

export async function getAdminPayrollReceipt(id) {
  return buildPayslipReceiptPayload(id, { allowDraft: true });
}

export async function deletePayrollRecord(id) {
  const existing = await prisma.payroll.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Payroll record not found.', 404);
  }

  if (existing.status === 'PAID') {
    throw new AppError('Paid payroll records cannot be deleted.', 400);
  }

  await prisma.payroll.delete({ where: { id } });
  return { id };
}
