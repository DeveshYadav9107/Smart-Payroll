import { Printer } from '@phosphor-icons/react';
import { ModalShell } from './ModalShell.jsx';
import { StatusBadge } from './StatusBadge.jsx';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function money(val) {
  return Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function statusTone(status) {
  if (status === 'PAID') return 'success';
  if (status === 'GENERATED') return 'warning';
  return 'neutral';
}

export function PayslipModal({ isOpen, onClose, receipt, loading = false, error = '' }) {
  const payroll = receipt?.payroll;
  const employee = receipt?.employee;
  const school = receipt?.school;

  const totalDeductions = payroll
    ? Number(payroll.pfDeduction || 0) +
      Number(payroll.taxDeduction || 0) +
      Number(payroll.otherDeductions || 0)
    : 0;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={payroll ? `Payslip — ${payroll.payslipNumber}` : 'Payslip Receipt'}
      subtitle={
        payroll
          ? `${MONTH_NAMES[(payroll.month || 1) - 1] || payroll.month} ${payroll.year}`
          : undefined
      }
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <div className="py-10 text-center text-xs text-slate-500">Loading payslip...</div>
      ) : error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      ) : !payroll || !employee ? (
        <div className="py-8 text-center text-xs text-slate-500">No payslip data available.</div>
      ) : (
        <div className="space-y-5">
          {/* Print Container */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 print:border-0 print:p-0">
            {/* School Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={school?.logoUrl || '/rms-logo.png'}
                  alt="School Logo"
                  className="h-12 w-12 rounded object-contain"
                />
                <div>
                  <h3 className="font-heading text-base font-bold text-[#0A2240]">
                    {school?.schoolName || 'RMS World School'}
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    {[school?.address, school?.city, school?.state, school?.pincode]
                      .filter(Boolean)
                      .join(', ') || 'Official Salary Payslip • RMS Group of Institutions'}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <StatusBadge label={payroll.status} tone={statusTone(payroll.status)} />
                <p className="font-tabular mt-1 text-xs font-semibold text-[#334155]">
                  {payroll.payslipNumber}
                </p>
              </div>
            </div>

            {/* Employee & Attendance Grid */}
            <div className="grid gap-3 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-2">
              <div className="space-y-1">
                <p>
                  <span className="text-slate-500">Employee:</span>{' '}
                  <strong className="text-slate-900">
                    {employee.firstName} {employee.lastName}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Staff ID:</span>{' '}
                  <span className="font-mono text-slate-800">{employee.staffId}</span>
                </p>
                <p>
                  <span className="text-slate-500">Department:</span>{' '}
                  <span>{employee.department?.name || '—'}</span>
                </p>
                <p>
                  <span className="text-slate-500">Designation:</span>{' '}
                  <span>{employee.designation || employee.employeeRole}</span>
                </p>
              </div>
              <div className="space-y-1">
                <p>
                  <span className="text-slate-500">Bank:</span>{' '}
                  <span>{employee.bankName || '—'}</span>
                </p>
                <p>
                  <span className="text-slate-500">Account No:</span>{' '}
                  <span className="font-mono">{employee.bankAccountNo || '—'}</span>
                </p>
                <p>
                  <span className="text-slate-500">PAN / IFSC:</span>{' '}
                  <span className="font-mono">
                    {[employee.panNumber, employee.ifscCode].filter(Boolean).join(' / ') || '—'}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500">Attendance:</span>{' '}
                  <span>
                    {payroll.presentDays}/{payroll.workingDays} present • {payroll.leaveDays}{' '}
                    leave • {payroll.absentDays} absent
                  </span>
                </p>
              </div>
            </div>

            {/* Earnings vs Deductions */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200">
                <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                  Earnings
                </div>
                <div className="space-y-2 p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Basic Salary</span>
                    <span className="font-tabular font-medium">{money(payroll.basicSalary)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">HRA</span>
                    <span className="font-tabular font-medium">{money(payroll.hra)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Allowances</span>
                    <span className="font-tabular font-medium">{money(payroll.allowances)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold text-[#0A2240]">
                    <span>Gross Salary</span>
                    <span className="font-tabular">{money(payroll.grossSalary)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200">
                <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                  Deductions
                </div>
                <div className="space-y-2 p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">PF Deduction</span>
                    <span className="font-tabular font-medium">{money(payroll.pfDeduction)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tax Deduction</span>
                    <span className="font-tabular font-medium">{money(payroll.taxDeduction)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Other / Unpaid Absence</span>
                    <span className="font-tabular font-medium">{money(payroll.otherDeductions)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold text-[#0A2240]">
                    <span>Total Deductions</span>
                    <span className="font-tabular">{money(totalDeductions)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Net Salary Bar */}
            <div className="flex flex-wrap items-center justify-between rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-4 py-3 text-sm text-[#0A2240]">
              <span className="font-semibold">Net Payable Salary</span>
              <span className="font-tabular text-lg font-bold">{money(payroll.netSalary)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-medium text-[#334155] transition-colors hover:bg-[#FAF9F6]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#13345E]"
            >
              <Printer className="h-3.5 w-3.5 text-[#E8CA7A]" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}
