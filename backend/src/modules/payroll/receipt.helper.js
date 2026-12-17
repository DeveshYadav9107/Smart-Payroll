import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { getSchoolProfile } from '../admin/school.service.js';

export function maskBankAccount(accountNo) {
  if (!accountNo) return null;
  const trimmed = String(accountNo).trim();
  if (trimmed.length <= 4) return trimmed;
  return `${'X'.repeat(trimmed.length - 4)}${trimmed.slice(-4)}`;
}

export function serializePayrollRecord(record) {
  if (!record) return null;
  return {
    id: record.id,
    employeeId: record.employeeId,
    month: record.month,
    year: record.year,
    workingDays: record.workingDays,
    presentDays: Number(record.presentDays || 0),
    leaveDays: Number(record.leaveDays || 0),
    absentDays: Number(record.absentDays || 0),
    basicSalary: Number(record.basicSalary || 0),
    hra: Number(record.hra || 0),
    allowances: Number(record.allowances || 0),
    grossSalary: Number(record.grossSalary || 0),
    pfDeduction: Number(record.pfDeduction || 0),
    taxDeduction: Number(record.taxDeduction || 0),
    otherDeductions: Number(record.otherDeductions || 0),
    netSalary: Number(record.netSalary || 0),
    status: record.status,
    paidAt: record.paidAt,
    payslipNumber: record.payslipNumber,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    ...(record.employee
      ? {
          employee: {
            id: record.employee.id,
            staffId: record.employee.staffId,
            firstName: record.employee.firstName,
            lastName: record.employee.lastName,
            email: record.employee.email,
            designation: record.employee.designation,
            employeeRole: record.employee.employeeRole,
            dateOfJoining: record.employee.dateOfJoining,
            department: record.employee.department || null,
          },
        }
      : {}),
  };
}

export async function buildPayslipReceiptPayload(
  payrollId,
  { expectedEmployeeId = null, allowDraft = true } = {}
) {
  const payroll = await prisma.payroll.findUnique({
    where: { id: payrollId },
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          designation: true,
          employeeRole: true,
          dateOfJoining: true,
          bankName: true,
          bankAccountNo: true,
          ifscCode: true,
          panNumber: true,
          department: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
      },
    },
  });

  if (!payroll) {
    throw new AppError('Payslip record not found.', 404);
  }

  if (expectedEmployeeId && payroll.employeeId !== expectedEmployeeId) {
    throw new AppError('Access denied. This payslip does not belong to you.', 403);
  }

  if (!allowDraft && payroll.status === 'DRAFT') {
    throw new AppError('Payslip is still in DRAFT status and not yet released.', 403);
  }

  const school = await getSchoolProfile();

  return {
    payroll: serializePayrollRecord({
      ...payroll,
      employee: undefined,
    }),
    employee: {
      id: payroll.employee.id,
      staffId: payroll.employee.staffId,
      firstName: payroll.employee.firstName,
      lastName: payroll.employee.lastName,
      email: payroll.employee.email,
      phone: payroll.employee.phone,
      designation: payroll.employee.designation,
      employeeRole: payroll.employee.employeeRole,
      dateOfJoining: payroll.employee.dateOfJoining,
      department: payroll.employee.department,
      bankName: payroll.employee.bankName,
      bankAccountNo: maskBankAccount(payroll.employee.bankAccountNo),
      ifscCode: payroll.employee.ifscCode,
      panNumber: payroll.employee.panNumber,
    },
    school,
  };
}
