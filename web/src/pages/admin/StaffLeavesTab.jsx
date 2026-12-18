import { useCallback, useEffect, useState } from 'react';
import { Check, X } from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';

function formatDate(v) {
  if (!v) return '—';
  return new Date(v).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function statusTone(status) {
  if (status === 'APPROVED') return 'success';
  if (status === 'REJECTED') return 'danger';
  if (status === 'PENDING') return 'warning';
  return 'neutral';
}

export function StaffLeavesTab() {
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [reviewItem, setReviewItem] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('APPROVED');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listLeaves(
        statusFilter ? { status: statusFilter } : {}
      );
      setLeaves(res.data?.leaves || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch staff leave applications.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const openReview = (item, targetStatus) => {
    setReviewItem(item);
    setReviewStatus(targetStatus);
    setAdminRemarks('');
    setReviewError('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewItem) return;
    setSaving(true);
    setReviewError('');
    setNotice('');
    try {
      await adminApi.reviewLeave(reviewItem.id, {
        status: reviewStatus,
        adminRemarks,
      });
      setReviewItem(null);
      setNotice(`Staff leave ${reviewStatus.toLowerCase()}.`);
      await loadLeaves();
    } catch (err) {
      setReviewError(extractApiError(err, 'Unable to submit leave review.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="prestige-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5">
        <div>
          <p className="font-heading text-sm font-bold text-[#0A2240]">
            Faculty &amp; Staff Leave Requests
          </p>
          <p className="text-[11px] text-[#64748B]">
            Approve or reject pending leave applications submitted from the Staff Portal
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs font-semibold text-[#0A2240]"
        >
          <option value="PENDING">Pending Only</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="">All Requests</option>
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

      <div className="prestige-card overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FBF6EA] text-[#0A2240]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Staff Member
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Type
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Dates
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Reason
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F6]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                    Loading staff leave requests...
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                    No leave requests matching the filter.
                  </td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr key={l.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A2240]">
                        {l.employee?.firstName} {l.employee?.lastName}
                      </p>
                      <p className="font-tabular text-[11px] text-[#64748B]">
                        {l.employee?.staffId}
                        {l.employee?.department?.name ? ` • ${l.employee.department.name}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#334155]">{l.leaveType}</td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">
                      {formatDate(l.fromDate)} — {formatDate(l.toDate)} ({l.totalDays}d)
                    </td>
                    <td className="max-w-xs px-4 py-3 text-[#334155]">{l.reason}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={l.status} tone={statusTone(l.status)} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {l.status === 'PENDING' ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openReview(l, 'APPROVED')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857] hover:bg-[#D1FAE5]"
                          >
                            <Check className="h-3 w-3" weight="bold" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openReview(l, 'REJECTED')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
                          >
                            <X className="h-3 w-3" weight="bold" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#64748B]">
                          {l.adminRemarks || 'Reviewed'}
                        </span>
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
        isOpen={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        title={reviewStatus === 'APPROVED' ? 'Approve Staff Leave' : 'Reject Staff Leave'}
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          {reviewError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {reviewError}
            </div>
          )}

          {reviewItem && (
            <div className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-3 text-xs">
              <p className="font-bold text-[#0A2240]">
                {reviewItem.employee?.firstName} {reviewItem.employee?.lastName} (
                <span className="font-tabular">{reviewItem.employee?.staffId}</span>)
              </p>
              <p className="font-tabular mt-0.5 text-[11px] text-[#64748B]">
                {reviewItem.leaveType} • {formatDate(reviewItem.fromDate)} –{' '}
                {formatDate(reviewItem.toDate)} ({reviewItem.totalDays} days)
              </p>
              <p className="mt-1.5 text-[#334155]">{reviewItem.reason}</p>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Admin Remarks (Optional)
            </label>
            <textarea
              rows={3}
              value={adminRemarks}
              onChange={(e) => setAdminRemarks(e.target.value)}
              placeholder="Optional note visible to the staff member..."
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReviewItem(null)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 ${
                reviewStatus === 'APPROVED'
                  ? 'bg-[#047857] hover:bg-[#065F46]'
                  : 'bg-[#B91C1C] hover:bg-[#991B1B]'
              }`}
            >
              {saving
                ? 'Saving...'
                : reviewStatus === 'APPROVED'
                  ? 'Confirm Approval'
                  : 'Confirm Rejection'}
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
