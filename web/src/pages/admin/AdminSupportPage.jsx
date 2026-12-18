import { useCallback, useEffect, useState } from 'react';
import { ChatText, MagnifyingGlass } from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';

const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

function statusTone(status) {
  if (status === 'RESOLVED' || status === 'CLOSED') return 'success';
  if (status === 'IN_PROGRESS') return 'warning';
  return 'neutral';
}

export function AdminSupportPage() {
  const [tickets, setTickets] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [replyTarget, setReplyTarget] = useState(null);
  const [replyStatus, setReplyStatus] = useState('RESOLVED');
  const [adminReply, setAdminReply] = useState('');
  const [saving, setSaving] = useState(false);
  const [replyError, setReplyError] = useState('');

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listSupportTickets({
        ...(roleFilter ? { raisedByRole: roleFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setTickets(res.data?.tickets || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch support tickets.'));
    } finally {
      setLoading(false);
    }
  }, [roleFilter, statusFilter, search]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const openReplyModal = (ticket) => {
    setReplyTarget(ticket);
    setReplyStatus(ticket.status);
    setAdminReply(ticket.adminReply || '');
    setReplyError('');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!replyTarget) return;
    setSaving(true);
    setReplyError('');
    setNotice('');
    try {
      await adminApi.updateSupportTicket(replyTarget.id, {
        status: replyStatus,
        adminReply,
      });
      setNotice(`Ticket ${replyTarget.ticketNumber} updated.`);
      setReplyTarget(null);
      await loadTickets();
    } catch (err) {
      setReplyError(extractApiError(err, 'Failed to update ticket.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">Help &amp; Support</h1>
        <p className="text-xs text-[#64748B]">
          Review and resolve support tickets raised by Staff and Students
        </p>
      </div>

      <div className="prestige-card grid gap-2.5 rounded-xl p-3.5 sm:grid-cols-3">
        <div className="relative">
          <MagnifyingGlass className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#8C6A22]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket #, subject, message..."
            className="w-full rounded-lg border border-[#E6E8EC] py-2 pr-3 pl-9 text-xs focus:border-[#C89B3C] focus:outline-none"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Roles</option>
          <option value="STAFF">Staff</option>
          <option value="STUDENT">Student</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          {TICKET_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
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

      <div className="prestige-card overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FAF9F6] text-[#0A2240]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Ticket #</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Raised By</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Category</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Subject &amp; Message</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Loading support tickets...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No support tickets found.
                  </td>
                </tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAF9F6]">
                    <td className="font-tabular px-4 py-3 font-medium text-[#0A2240]">
                      {t.ticketNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A2240]">
                        {t.raisedByUser?.name || t.raisedById}
                      </p>
                      <p className="font-tabular text-[11px] text-[#64748B]">
                        {t.raisedByRole} {t.raisedByUser?.code ? `• ${t.raisedByUser.code}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#334155]">{t.category}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A2240]">{t.subject}</p>
                      <p className="mt-0.5 text-[#64748B]">{t.message}</p>
                      {t.adminReply && (
                        <p className="mt-1 rounded border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-1 text-[11px] text-[#0A2240]">
                          Reply: {t.adminReply}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={t.status} tone={statusTone(t.status)} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openReplyModal(t)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E6E8EC] px-2.5 py-1 text-[11px] font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                      >
                        <ChatText className="h-3.5 w-3.5" /> Reply &amp; Update
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ModalShell
        isOpen={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        title={`Update Ticket ${replyTarget?.ticketNumber || ''}`}
        subtitle={replyTarget?.subject}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          {replyError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {replyError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Status *</label>
            <select
              value={replyStatus}
              onChange={(e) => setReplyStatus(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Admin Reply</label>
            <textarea
              rows={4}
              value={adminReply}
              onChange={(e) => setAdminReply(e.target.value)}
              placeholder="Write response to staff/student..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setReplyTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {saving ? 'Updating...' : 'Save Update'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
