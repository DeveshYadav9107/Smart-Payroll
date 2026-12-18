import { useCallback, useEffect, useState } from 'react';
import { ArrowSquareOut, Check, CurrencyInr, Plus, Trash, X } from '@phosphor-icons/react';
import { adminApi } from '../../../api/adminApi.js';
import { paymentApi } from '../../../api/paymentApi.js';
import { extractApiError } from '../../../api/authApi.js';
import { StatusBadge } from '../../../components/StatusBadge.jsx';
import { ModalShell } from '../../../components/ModalShell.jsx';
import { ConfirmModal } from '../../../components/ConfirmModal.jsx';

function money(val) {
  return Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function feeStatusTone(status) {
  if (status === 'PAID' || status === 'APPROVED') return 'success';
  if (status === 'PARTIAL' || status === 'UNDER_REVIEW' || status === 'PENDING') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function FeesVerificationTab() {
  const [feeRecords, setFeeRecords] = useState([]);
  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('PENDING');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Assign Fee Modal
  const [assignOpen, setAssignOpen] = useState(false);
  const [scope, setScope] = useState('CLASS'); // 'STUDENT' | 'CLASS'
  const [form, setForm] = useState({
    studentId: '',
    className: '',
    section: '',
    feeTitle: '',
    feeCategory: 'TUITION',
    academicYear: '2026-2027',
    dueDate: '',
    totalAmount: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete Fee Record Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Record Offline Payment Modal
  const [offlineTarget, setOfflineTarget] = useState(null);
  const [offlineForm, setOfflineForm] = useState({
    amount: '',
    paymentMethod: 'CASH',
    transactionRef: '',
    paidAt: new Date().toISOString().slice(0, 10),
    remarks: '',
  });
  const [savingOffline, setSavingOffline] = useState(false);
  const [offlineError, setOfflineError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [recRes, payRes, stuRes] = await Promise.all([
        paymentApi.listFeeRecords(),
        paymentApi.listFeePayments(
          paymentStatusFilter ? { status: paymentStatusFilter } : {}
        ),
        adminApi.listStudents({ page: 1, limit: 100, isActive: 'true' }),
      ]);
      setFeeRecords(recRes.data?.records || []);
      setPayments(payRes.data?.payments || []);
      const stuList = stuRes.data?.students || [];
      setStudents(stuList);
      setForm((p) => ({ ...p, studentId: p.studentId || stuList[0]?.id || '' }));
    } catch (err) {
      setError(extractApiError(err, 'Failed to load fee records and payments.'));
    } finally {
      setLoading(false);
    }
  }, [paymentStatusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssignFee = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    setNotice('');
    try {
      const payload = {
        ...(scope === 'STUDENT'
          ? { studentId: form.studentId }
          : { className: form.className, section: form.section }),
        feeTitle: form.feeTitle,
        feeCategory: form.feeCategory || 'TUITION',
        academicYear: form.academicYear,
        dueDate: form.dueDate,
        totalAmount: Number(form.totalAmount),
      };
      const res = await paymentApi.createFeeRecords(payload);
      setAssignOpen(false);
      setForm((p) => ({ ...p, feeTitle: '', totalAmount: '', dueDate: '' }));
      setNotice(res.message || 'Fee record(s) assigned.');
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to assign fee.'));
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyPayment = async (payment, status) => {
    setError('');
    setNotice('');
    try {
      await paymentApi.verifyFeePayment(payment.id, status);
      setNotice(`Payment ${payment.receiptNumber} ${status.toLowerCase()}.`);
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to verify payment.'));
    }
  };

  const handleDeleteRecord = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await paymentApi.deleteFeeRecord(deleteTarget.id);
      setDeleteTarget(null);
      setNotice('Fee record deleted.');
      await loadData();
    } catch (err) {
      setDeleteError(extractApiError(err, 'Unable to delete fee record.'));
    } finally {
      setDeleting(false);
    }
  };

  const openOfflineModal = (record) => {
    const due = Math.max(
      0,
      Number(record.pendingAmount ?? Number(record.totalAmount) - Number(record.paidAmount || 0))
    );
    setOfflineTarget(record);
    setOfflineForm({
      amount: String(due),
      paymentMethod: 'CASH',
      transactionRef: '',
      paidAt: new Date().toISOString().slice(0, 10),
      remarks: '',
    });
    setOfflineError('');
  };

  const handleRecordOfflinePayment = async (e) => {
    e.preventDefault();
    if (!offlineTarget) return;
    setSavingOffline(true);
    setOfflineError('');
    setNotice('');
    try {
      const res = await paymentApi.recordOfflinePayment(offlineTarget.id, {
        amount: Number(offlineForm.amount),
        paymentMethod: offlineForm.paymentMethod,
        transactionRef: offlineForm.transactionRef.trim() || null,
        paidAt: offlineForm.paidAt || undefined,
        remarks: offlineForm.remarks.trim() || null,
      });
      setOfflineTarget(null);
      setNotice(
        `${res.message || 'Offline payment recorded.'} Receipt: ${res.data?.payment?.receiptNumber || ''}`
      );
      await loadData();
    } catch (err) {
      setOfflineError(extractApiError(err, 'Failed to record offline payment.'));
    } finally {
      setSavingOffline(false);
    }
  };

  return (
    <div className="space-y-6">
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

      {/* Pending / All Payment Verifications */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#0B2545]">
            Student Fee Payment Verification
          </h2>
          <select
            value={paymentStatusFilter}
            onChange={(e) => setPaymentStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="PENDING">Pending Verification</option>
            <option value="">All Payments</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-[#FAF6EC] text-[#0B2545]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Receipt #</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Student</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Fee Title</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Method / Ref</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Proof</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Verify</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                      Loading payments...
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                      No fee payments matching filter.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-medium text-slate-800">
                        {p.receiptNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {p.student?.firstName} {p.student?.lastName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {p.student?.rollNumber} • {p.student?.className}-{p.student?.section}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{p.feeRecord?.feeTitle}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {money(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {p.paymentMethod} {p.transactionRef ? `• ${p.transactionRef}` : ''}
                      </td>
                      <td className="px-4 py-3">
                        {p.proofImageUrl ? (
                          <a
                            href={p.proofImageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#8C6A22] transition-colors hover:text-[#0A2240] hover:underline"
                          >
                            <ArrowSquareOut size={12} weight="regular" /> View Proof
                          </a>
                        ) : (
                          <span className="text-slate-400">None</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={p.status} tone={feeStatusTone(p.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.status === 'PENDING' ? (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleVerifyPayment(p, 'APPROVED')}
                              className="inline-flex items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-medium text-[#047857] transition-colors hover:bg-emerald-100"
                            >
                              <Check size={12} weight="bold" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerifyPayment(p, 'REJECTED')}
                              className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-medium text-[#B91C1C] transition-colors hover:bg-rose-100"
                            >
                              <X size={12} weight="bold" /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400">Verified</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Fee Records */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#0B2545]">Student Fee Records</h2>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setAssignOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
          >
            <Plus size={16} weight="bold" />
            <span>Assign Fee</span>
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-[#FAF6EC] text-[#0B2545]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Student</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Fee Title</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Due Date</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Original</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Scholarship</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Net Payable</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Paid</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {feeRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-slate-500">
                      No fee records assigned yet.
                    </td>
                  </tr>
                ) : (
                  feeRecords.map((r) => {
                    const original = r.originalAmount ?? r.totalAmount;
                    const discount = Number(r.scholarshipDiscount || 0);
                    return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {r.student?.firstName} {r.student?.lastName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {r.student?.rollNumber} • {r.student?.className}-{r.student?.section}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        <div>{r.feeTitle} ({r.academicYear})</div>
                        {r.feeCategory && (
                          <span className="mt-0.5 inline-block rounded bg-[#FAF6EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#85662D]">
                            {r.feeCategory}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {new Date(r.dueDate).toLocaleDateString(undefined, { timeZone: 'UTC' })}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{money(original)}</td>
                      <td className="px-4 py-3">
                        {discount > 0 ? (
                          <div>
                            <span className="font-medium text-emerald-700">-{money(discount)}</span>
                            {r.scholarshipLabel && (
                              <div className="max-w-[140px] truncate text-[10px] text-slate-500">
                                {r.scholarshipLabel}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#0B2545]">{money(r.totalAmount)}</td>
                      <td className="px-4 py-3 text-emerald-700">{money(r.paidAmount)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge label={r.status} tone={feeStatusTone(r.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {r.status !== 'PAID' &&
                            Number(r.pendingAmount ?? Number(r.totalAmount) - Number(r.paidAmount || 0)) >
                              0 && (
                              <button
                                type="button"
                                onClick={() => openOfflineModal(r)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857] transition-colors hover:bg-emerald-100"
                              >
                                <CurrencyInr size={13} weight="bold" />
                                <span>Record Offline Payment</span>
                              </button>
                            )}
                          {Number(r.paidAmount) === 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget(r);
                              }}
                              className="rounded-md border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                              title="Delete Fee Record"
                            >
                              <Trash size={14} weight="regular" />
                            </button>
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
      </div>

      {/* Assign Fee Modal */}
      <ModalShell
        isOpen={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Student Fee"
      >
        <form onSubmit={handleAssignFee} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setScope('CLASS')}
              className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${
                scope === 'CLASS'
                  ? 'border-[#0B2545] bg-[#0B2545] text-[#E3C68A]'
                  : 'border-slate-300 text-slate-600 hover:bg-[#FAF6EC]'
              }`}
            >
              Bulk by Class
            </button>
            <button
              type="button"
              onClick={() => setScope('STUDENT')}
              className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${
                scope === 'STUDENT'
                  ? 'border-[#0B2545] bg-[#0B2545] text-[#E3C68A]'
                  : 'border-slate-300 text-slate-600 hover:bg-[#FAF6EC]'
              }`}
            >
              Single Student
            </button>
          </div>

          {scope === 'STUDENT' ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Student *</label>
              <select
                required
                value={form.studentId}
                onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Select Student</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.rollNumber} • {s.className}-{s.section})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Class *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 10"
                  value={form.className}
                  onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Section (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. A"
                  value={form.section}
                  onChange={(e) => setForm((p) => ({ ...p, section: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Fee Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Term 1 Tuition Fee"
                value={form.feeTitle}
                onChange={(e) => setForm((p) => ({ ...p, feeTitle: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Fee Category *
              </label>
              <select
                value={form.feeCategory}
                onChange={(e) => setForm((p) => ({ ...p, feeCategory: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="TUITION">TUITION</option>
                <option value="TRANSPORT">TRANSPORT</option>
                <option value="FACILITY">FACILITY</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Academic Year *
              </label>
              <input
                type="text"
                required
                value={form.academicYear}
                onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Due Date *</label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Amount *</label>
              <input
                type="number"
                required
                min={1}
                step="0.01"
                value={form.totalAmount}
                onChange={(e) => setForm((p) => ({ ...p, totalAmount: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setAssignOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {saving ? 'Assigning...' : 'Assign Fee'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Record Offline Payment Modal */}
      <ModalShell
        isOpen={Boolean(offlineTarget)}
        onClose={() => setOfflineTarget(null)}
        title="Record Offline / Counter Fee Payment"
        subtitle={
          offlineTarget
            ? `${offlineTarget.student?.firstName} ${offlineTarget.student?.lastName} (${offlineTarget.student?.rollNumber}) — ${offlineTarget.feeTitle}`
            : ''
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRecordOfflinePayment} className="space-y-4">
          {offlineError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {offlineError}
            </div>
          )}

          {offlineTarget && (
            <div className="rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] px-3.5 py-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Remaining Balance Due:</span>
                <span className="font-tabular font-bold text-[#0A2240]">
                  ₹
                  {money(
                    offlineTarget.pendingAmount ??
                      Number(offlineTarget.totalAmount) - Number(offlineTarget.paidAmount || 0)
                  )}
                </span>
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Amount Received (INR) *
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                max={
                  offlineTarget
                    ? String(
                        Math.max(
                          0,
                          Number(
                            offlineTarget.pendingAmount ??
                              Number(offlineTarget.totalAmount) -
                                Number(offlineTarget.paidAmount || 0)
                          )
                        )
                      )
                    : undefined
                }
                value={offlineForm.amount}
                onChange={(e) => setOfflineForm((p) => ({ ...p, amount: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Payment Mode *
              </label>
              <select
                value={offlineForm.paymentMethod}
                onChange={(e) => setOfflineForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="CASH">Cash Counter</option>
                <option value="CHEQUE">Cheque / DD</option>
                <option value="BANK_TRANSFER">Bank Transfer (NEFT/IMPS)</option>
                <option value="UPI_OFFLINE">Offline UPI / POS</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Payment Date
              </label>
              <input
                type="date"
                value={offlineForm.paidAt}
                onChange={(e) => setOfflineForm((p) => ({ ...p, paidAt: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Slip / Cheque / Ref #
              </label>
              <input
                type="text"
                value={offlineForm.transactionRef}
                onChange={(e) => setOfflineForm((p) => ({ ...p, transactionRef: e.target.value }))}
                placeholder="Optional counter slip #"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Remarks</label>
            <input
              type="text"
              value={offlineForm.remarks}
              onChange={(e) => setOfflineForm((p) => ({ ...p, remarks: e.target.value }))}
              placeholder="e.g. Received at accounts desk"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setOfflineTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingOffline}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white hover:bg-[#13345E] disabled:opacity-60"
            >
              {savingOffline ? 'Posting...' : 'Confirm & Mark Paid'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRecord}
        title="Delete Fee Record"
        message={`Delete '${deleteTarget?.feeTitle}'?`}
        loading={deleting}
        error={deleteError}
      />
    </div>
  );
}
