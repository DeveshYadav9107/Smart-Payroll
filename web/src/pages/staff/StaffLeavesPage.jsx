import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash } from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';

const LEAVE_TYPES = ['CASUAL', 'SICK', 'EARNED', 'MATERNITY', 'UNPAID', 'OTHER'];

function formatDate(v) {
  if (!v) return '—';
  return new Date(v).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function statusTone(status) {
  if (status === 'APPROVED') return 'success';
  if (status === 'PENDING') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function StaffLeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [summary, setSummary] = useState({ PENDING: 0, APPROVED: 0, REJECTED: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    leaveType: 'CASUAL',
    fromDate: '',
    toDate: '',
    reason: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.listLeaves();
      setLeaves(res.data?.leaves || []);
      setSummary(res.data?.summary || { PENDING: 0, APPROVED: 0, REJECTED: 0 });
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch leaves.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const handleApply = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    setNotice('');
    try {
      await staffApi.applyLeave(form);
      setModalOpen(false);
      setForm({ leaveType: 'CASUAL', fromDate: '', toDate: '', reason: '' });
      setNotice('Leave application submitted.');
      await loadLeaves();
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to apply leave.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (id) => {
    setError('');
    setNotice('');
    try {
      await staffApi.cancelLeave(id);
      setNotice('Pending leave request cancelled.');
      await loadLeaves();
    } catch (err) {
      setError(extractApiError(err, 'Unable to cancel leave.'));
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Leave Management</h1>
          <p className="text-xs text-[#64748B]">Apply for leave and track approval status</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus className="h-4 w-4" />
          <span>Apply Leave</span>
        </button>
      </div>

      {/* Summary Badges */}
      <div className="flex flex-wrap gap-3">
        <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-xs text-[#B45309]">
          Pending: <strong className="font-tabular">{summary.PENDING}</strong>
        </div>
        <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2 text-xs text-[#047857]">
          Approved: <strong className="font-tabular">{summary.APPROVED}</strong>
        </div>
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs text-[#B91C1C]">
          Rejected: <strong className="font-tabular">{summary.REJECTED}</strong>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857]">
          {notice}
        </div>
      )}

      <div className="prestige-card overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FAF9F6] text-[#0A2240]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">From</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">To</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Days</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Reason</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Admin Remarks</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    Loading leaves...
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    No leave applications yet.
                  </td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr key={l.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-semibold text-[#0A2240]">{l.leaveType}</td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">{formatDate(l.fromDate)}</td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">{formatDate(l.toDate)}</td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">{l.totalDays}</td>
                    <td className="px-4 py-3 text-[#334155]">{l.reason}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={l.status} tone={statusTone(l.status)} />
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">{l.adminRemarks || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      {l.status === 'PENDING' ? (
                        <button
                          type="button"
                          onClick={() => handleCancel(l.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] px-2.5 py-1 text-[11px] font-medium text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                        >
                          <Trash className="h-3.5 w-3.5" /> Cancel
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Apply for Leave"
      >
        <form onSubmit={handleApply} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Leave Type *</label>
            <select
              value={form.leaveType}
              onChange={(e) => setForm((p) => ({ ...p, leaveType: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {LEAVE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">From Date *</label>
              <input
                type="date"
                required
                value={form.fromDate}
                onChange={(e) => setForm((p) => ({ ...p, fromDate: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">To Date *</label>
              <input
                type="date"
                required
                value={form.toDate}
                onChange={(e) => setForm((p) => ({ ...p, toDate: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Reason *</label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={form.reason}
              onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
            >
              {saving ? 'Submitting...' : 'Submit Leave'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
