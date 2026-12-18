import { useCallback, useEffect, useState } from 'react';
import { CheckCircle, FileText, PencilSimple, Play, Plus, Trash } from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { employeeApi } from '../../api/employeeApi.js';
import { payrollApi } from '../../api/payrollApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { PayslipModal } from '../../components/PayslipModal.jsx';
import { CsvExportButton } from '../../components/CsvExportButton.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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

export function AdminPayrollPage() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getUTCMonth() + 1));
  const [year, setYear] = useState(String(now.getUTCFullYear()));
  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [search, setSearch] = useState('');

  const [records, setRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Generate Modal
  const [genOpen, setGenOpen] = useState(false);
  const [genMonth, setGenMonth] = useState(String(now.getUTCMonth() + 1));
  const [genYear, setGenYear] = useState(String(now.getUTCFullYear()));
  const [genEmployeeId, setGenEmployeeId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');

  // Edit Deductions Modal
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    allowances: 0,
    pfDeduction: 0,
    taxDeduction: 0,
    otherDeductions: 0,
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  // Receipt Modal
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const [receiptData, setReceiptData] = useState(null);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadMetadata = useCallback(async () => {
    try {
      const [deptRes, empRes] = await Promise.all([
        adminApi.listDepartments(),
        employeeApi.listEmployees({ page: 1, limit: 100, isActive: 'true' }),
      ]);
      setDepartments(deptRes.data?.departments || []);
      setEmployees(empRes.data?.employees || []);
    } catch (_err) {
      // Non-fatal
    }
  }, []);

  const loadPayrolls = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await payrollApi.listPayroll({
        ...(month ? { month: Number(month) } : {}),
        ...(year ? { year: Number(year) } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(deptFilter ? { departmentId: deptFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setRecords(res.data?.records || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load payroll records.'));
    } finally {
      setLoading(false);
    }
  }, [month, year, statusFilter, deptFilter, search]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadPayrolls();
  }, [loadPayrolls]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenError('');
    setGenerating(true);
    setNotice('');
    try {
      const res = await payrollApi.generatePayroll({
        month: Number(genMonth),
        year: Number(genYear),
        employeeId: genEmployeeId || null,
      });
      setGenOpen(false);
      setMonth(genMonth);
      setYear(genYear);
      setNotice(res.message || 'Payroll generated.');
      await loadPayrolls();
    } catch (err) {
      setGenError(extractApiError(err, 'Payroll generation failed.'));
    } finally {
      setGenerating(false);
    }
  };

  const openEditModal = (row) => {
    setEditTarget(row);
    setEditForm({
      allowances: row.allowances ?? 0,
      pfDeduction: row.pfDeduction ?? 0,
      taxDeduction: row.taxDeduction ?? 0,
      otherDeductions: row.otherDeductions ?? 0,
    });
    setEditError('');
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError('');
    setEditSaving(true);
    setNotice('');
    try {
      await payrollApi.updatePayroll(editTarget.id, {
        allowances: Number(editForm.allowances) || 0,
        pfDeduction: Number(editForm.pfDeduction) || 0,
        taxDeduction: Number(editForm.taxDeduction) || 0,
        otherDeductions: Number(editForm.otherDeductions) || 0,
      });
      setEditTarget(null);
      setNotice('Payroll updated.');
      await loadPayrolls();
    } catch (err) {
      setEditError(extractApiError(err, 'Failed to update payroll.'));
    } finally {
      setEditSaving(false);
    }
  };

  const handleStatusChange = async (row, nextStatus) => {
    setError('');
    setNotice('');
    try {
      await payrollApi.updatePayrollStatus(row.id, nextStatus);
      setNotice(`Payslip ${row.payslipNumber} marked ${nextStatus}.`);
      await loadPayrolls();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update payroll status.'));
    }
  };

  const openReceipt = async (row) => {
    setReceiptOpen(true);
    setReceiptLoading(true);
    setReceiptError('');
    setReceiptData(null);
    try {
      const res = await payrollApi.getReceipt(row.id);
      setReceiptData(res.data || null);
    } catch (err) {
      setReceiptError(extractApiError(err, 'Unable to load receipt.'));
    } finally {
      setReceiptLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await payrollApi.deletePayroll(deleteTarget.id);
      setDeleteTarget(null);
      setNotice('Payroll record deleted.');
      await loadPayrolls();
    } catch (err) {
      setDeleteError(extractApiError(err, 'Unable to delete payroll record.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Payroll Management</h1>
          <p className="text-xs text-[#64748B]">
            Generate monthly payroll from attendance, adjust deductions, and publish payslips
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CsvExportButton
            endpoint="payroll.csv"
            params={{ month: Number(month), year: Number(year) }}
            filename={`payroll-${year}-${String(month).padStart(2, '0')}.csv`}
            label="Export Payroll CSV"
          />

          <button
            type="button"
            onClick={() => {
              setGenError('');
              setGenOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
          >
            <Plus className="h-4 w-4" />
            <span>Generate Payroll</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-2.5 rounded-xl border border-[#E5E9F2] bg-white p-3.5 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          {MONTHS.map((m, idx) => (
            <option key={m} value={String(idx + 1)}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          {[now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1].map(
            (y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            )
          )}
        </select>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">DRAFT</option>
          <option value="GENERATED">GENERATED</option>
          <option value="PAID">PAID</option>
        </select>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or staff ID..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {/* Payroll Table */}
      <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-[#FAF6EC] text-[#0B2545]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Payslip #</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Employee</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Days (P/W)</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Gross</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Deductions</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Net Salary</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    Loading payroll records...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    No payroll records for this period. Click &quot;Generate Payroll&quot; to create them.
                  </td>
                </tr>
              ) : (
                records.map((row) => {
                  const deductions =
                    Number(row.pfDeduction || 0) +
                    Number(row.taxDeduction || 0) +
                    Number(row.otherDeductions || 0);
                  return (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-medium text-slate-800">
                        {row.payslipNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {row.employee?.firstName} {row.employee?.lastName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {row.employee?.staffId} • {row.employee?.department?.name || '—'}
                        </p>
                      </td>
                      <td className="font-tabular px-4 py-3 text-[#334155]">
                        {row.presentDays} / {row.workingDays}
                      </td>
                      <td className="font-tabular px-4 py-3 text-[#334155]">₹{money(row.grossSalary)}</td>
                      <td className="font-tabular px-4 py-3 text-[#B91C1C]">₹{money(deductions)}</td>
                      <td className="font-tabular px-4 py-3 font-semibold text-[#0A2240]">
                        ₹{money(row.netSalary)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={row.status} tone={statusTone(row.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openReceipt(row)}
                            className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                            title="View Receipt"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>

                          {row.status !== 'PAID' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(row)}
                                className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                                title="Edit Deductions"
                              >
                                <PencilSimple className="h-3.5 w-3.5" />
                              </button>

                              {row.status === 'DRAFT' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(row, 'GENERATED')}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-1 text-[11px] font-medium text-[#0A2240] hover:bg-[#F3E5C2]"
                                >
                                  <Play className="h-3 w-3 text-[#8C6A22]" weight="fill" /> Generate
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleStatusChange(row, 'PAID')}
                                className="inline-flex items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-1 text-[11px] font-medium text-[#047857] hover:bg-[#D1FAE5]"
                              >
                                <CheckCircle className="h-3 w-3" weight="fill" /> Mark Paid
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError('');
                                  setDeleteTarget(row);
                                }}
                                className="rounded-md border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                                title="Delete Payroll"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generate Payroll Modal */}
      <ModalShell
        isOpen={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate Monthly Payroll"
      >
        <form onSubmit={handleGenerate} className="space-y-4">
          {genError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {genError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Month *</label>
              <select
                value={genMonth}
                onChange={(e) => setGenMonth(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={String(idx + 1)}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Year *</label>
              <input
                type="number"
                required
                min={2000}
                max={2100}
                value={genYear}
                onChange={(e) => setGenYear(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Employee Scope
            </label>
            <select
              value={genEmployeeId}
              onChange={(e) => setGenEmployeeId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Active Employees (Bulk Generate)</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.firstName} {e.lastName} ({e.staffId})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setGenOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {generating ? 'Generating...' : 'Run Payroll Generation'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Edit Deductions Modal */}
      <ModalShell
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Payroll Deductions & Allowances"
        subtitle={
          editTarget
            ? `${editTarget.employee?.firstName} ${editTarget.employee?.lastName} (${editTarget.payslipNumber})`
            : ''
        }
      >
        <form onSubmit={handleEditSave} className="space-y-4">
          {editError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {editError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Allowances</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={editForm.allowances}
                onChange={(e) => setEditForm((p) => ({ ...p, allowances: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                PF Deduction
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={editForm.pfDeduction}
                onChange={(e) => setEditForm((p) => ({ ...p, pfDeduction: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tax Deduction
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={editForm.taxDeduction}
                onChange={(e) => setEditForm((p) => ({ ...p, taxDeduction: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Other Deductions
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={editForm.otherDeductions}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, otherDeductions: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {editSaving ? 'Saving...' : 'Recalculate & Save'}
            </button>
          </div>
        </form>
      </ModalShell>

      <PayslipModal
        isOpen={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        receipt={receiptData}
        loading={receiptLoading}
        error={receiptError}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Payroll Record"
        message={`Delete payslip ${deleteTarget?.payslipNumber}?`}
        loading={deleting}
        error={deleteError}
      />
    </section>
  );
}
