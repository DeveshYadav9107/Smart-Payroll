import { useCallback, useEffect, useState } from 'react';
import { ChatCircleText, LockKey, Plus } from '@phosphor-icons/react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { TicketChatModal } from '../../components/TicketChatModal.jsx';

const CATEGORIES = ['FEES', 'ACADEMICS', 'ATTENDANCE', 'EXAMS', 'PORTAL', 'OTHER'];

function statusTone(status) {
  if (status === 'RESOLVED' || status === 'CLOSED') return 'success';
  if (status === 'IN_PROGRESS') return 'warning';
  return 'neutral';
}

export function StudentSupportPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ subject: '', category: 'FEES', message: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [chatTicket, setChatTicket] = useState(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.listSupportTickets();
      setTickets(res.data?.tickets || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch support tickets.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    setNotice('');
    try {
      await studentApi.createSupportTicket(form);
      setModalOpen(false);
      setForm({ subject: '', category: 'FEES', message: '' });
      setNotice('Support ticket raised.');
      await loadTickets();
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to raise ticket.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Help &amp; Support</h1>
          <p className="text-xs text-[#64748B]">
            Raise support tickets for fees, academics, or portal assistance
          </p>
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
          <span>Raise Ticket</span>
        </button>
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
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Ticket #</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Category</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Subject &amp; Message</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Latest Reply</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Conversation</th>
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
                    No support tickets submitted yet.
                  </td>
                </tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="font-tabular px-4 py-3 font-medium text-slate-800">
                      {t.ticketNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{t.category}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{t.subject}</p>
                      <p className="mt-0.5 text-slate-500">{t.message}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={t.status} tone={statusTone(t.status)} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">{t.adminReply || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setChatTicket(t)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-3 py-1.5 text-[11px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
                      >
                        {t.status === 'CLOSED' ? (
                          <LockKey className="h-3.5 w-3.5 text-[#B91C1C]" />
                        ) : (
                          <ChatCircleText className="h-3.5 w-3.5 text-[#8C6A22]" weight="duotone" />
                        )}
                        <span>View Chat</span>
                        {Number(t._count?.messages || 0) > 0 && (
                          <span className="font-tabular rounded-full bg-white px-1.5 py-0.5 text-[10px] text-[#8C6A22]">
                            {t._count.messages}
                          </span>
                        )}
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
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Raise Support Ticket"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Subject *</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.subject}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Message *</label>
            <textarea
              rows={4}
              required
              minLength={5}
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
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
              {saving ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </ModalShell>

      <TicketChatModal
        isOpen={Boolean(chatTicket)}
        onClose={() => setChatTicket(null)}
        ticket={chatTicket}
        currentUserRole="STUDENT"
        fetchMessages={studentApi.listSupportTicketMessages}
        postMessage={studentApi.postSupportTicketMessage}
        onTicketUpdated={() => loadTickets()}
      />
    </section>
  );
}
