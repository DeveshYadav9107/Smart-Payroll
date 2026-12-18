import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../../api/adminApi.js';
import { extractApiError } from '../../../api/authApi.js';
import { StatusBadge } from '../../../components/StatusBadge.jsx';
import { ModalShell } from '../../../components/ModalShell.jsx';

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

export function StudentLeavesTab() {
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [reviewModal, setReviewModal] = useState(null);
  const [adminRemarks, setAdminRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listStudentLeaves(
        statusFilter ? { status: statusFilter } : {}
      );
      setLeaves(res.data?.leaves || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch student leaves.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const handleReview = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    setSaving(true);
    setReviewError('');
    setNotice('');
    try {
      await adminApi.reviewStudentLeave(reviewModal.item.id, {
        status: reviewModal.decision,
        adminRemarks,
      });
      setNotice(`Student leave ${reviewModal.decision.toLowerCase()}.`);
      setReviewModal(null);
      await loadLeaves();
    } catch (err) {
      setReviewError(extractApiError(err, 'Unable to review leave.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="PENDING">Pending Only</option>
          <option value="">All Requests</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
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

      <div className="prestige-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FBF6EA] text-[#0A2240]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Student</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Class</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Dates</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Reason</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Loading student leaves...
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No student leave applications found.
                  </td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr key={l.id} className="transition-colors hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A2240]">
                        {l.student?.firstName} {l.student?.lastName}
                      </p>
                      <p className="font-tabular text-[11px] text-slate-500">
                        {l.student?.rollNumber}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {l.student?.className}-{l.student?.section}
                    </td>
                    <td className="px-4 py-3 font-tabular text-slate-700">
                      {formatDate(l.fromDate)} — {formatDate(l.toDate)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{l.reason}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={l.status} tone={statusTone(l.status)} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {l.status === 'PENDING' ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAdminRemarks('');
                              setReviewError('');
                              setReviewModal({ item: l, decision: 'APPROVED' });
                            }}
                            className="rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-medium text-[#047857] transition-colors hover:bg-emerald-100"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAdminRemarks('');
                              setReviewError('');
                              setReviewModal({ item: l, decision: 'REJECTED' });
                            }}
                            className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-medium text-[#B91C1C] transition-colors hover:bg-rose-100"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-500">{l.adminRemarks || 'Reviewed'}</span>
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
        isOpen={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={`Review Leave (${reviewModal?.decision || ''})`}
      >
        <form onSubmit={handleReview} className="space-y-4">
          {reviewError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {reviewError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Admin Remarks (Optional)
            </label>
            <textarea
              rows={3}
              value={adminRemarks}
              onChange={(e) => setAdminRemarks(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setReviewModal(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`rounded-lg px-4 py-2 text-xs font-medium text-white disabled:opacity-60 ${
                reviewModal?.decision === 'APPROVED' ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            >
              {saving ? 'Saving...' : `Confirm ${reviewModal?.decision}`}
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
