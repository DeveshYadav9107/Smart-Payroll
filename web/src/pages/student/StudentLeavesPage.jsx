import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';

function formatDate(v) {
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

export function StudentLeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ fromDate: '', toDate: '', reason: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.listLeaves();
      setLeaves(res.data?.leaves || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch leave applications.'));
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
      await studentApi.applyLeave(form);
      setModalOpen(false);
      setForm({ fromDate: '', toDate: '', reason: '' });
      setNotice('Leave application submitted.');
      await loadLeaves();
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to submit leave application.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (id) => {
    setError('');
    setNotice('');
    try {
      await studentApi.cancelLeave(id);
      setNotice('Pending leave cancelled.');
      await loadLeaves();
    } catch (err) {
      setError(extractApiError(err, 'Unable to cancel leave.'));
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Leave Application</h1>
          <p className="text-xs text-slate-500">
            Apply for student leave and check administrator review status
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-amber-700"
        >
          <Plus className="h-4 w-4" />
          <span>Apply Leave</span>
        </button>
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

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">From</th>
                <th className="px-4 py-3 font-semibold">To</th>
                <th className="px-4 py-3 font-semibold">Reason</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Admin Remarks</th>
                <th className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Loading leaves...
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No leave applications yet.
                  </td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-700">{formatDate(l.fromDate)}</td>
                    <td className="px-4 py-3 text-slate-700">{formatDate(l.toDate)}</td>
                    <td className="px-4 py-3 text-slate-600">{l.reason}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={l.status} tone={statusTone(l.status)} />
                    </td>
                    <td className="px-4 py-3 text-slate-500">{l.adminRemarks || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      {l.status === 'PENDING' ? (
                        <button
                          type="button"
                          onClick={() => handleCancel(l.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3" /> Cancel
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
        title="Apply for Student Leave"
      >
        <form onSubmit={handleApply} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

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
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {saving ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
