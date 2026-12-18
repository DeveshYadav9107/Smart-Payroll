import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChatCircleText,
  CheckCircle,
  LockKey,
  MagnifyingGlass,
  PaperPlaneRight,
  XCircle,
} from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

function statusTone(status) {
  if (status === 'CLOSED') return 'danger';
  if (status === 'RESOLVED') return 'success';
  if (status === 'IN_PROGRESS') return 'warning';
  return 'info';
}

function formatMessageTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminSupportPage() {
  const [tickets, setTickets] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [selectedId, setSelectedId] = useState('');
  const [threadTicket, setThreadTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [replyDraft, setReplyDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const threadEndRef = useRef(null);

  const loadTickets = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await adminApi.listSupportTickets({
          ...(roleFilter ? { raisedByRole: roleFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        });
        const list = res.data?.tickets || [];
        setTickets(list);
        setSelectedId((prev) => {
          if (prev && list.some((t) => t.id === prev)) return prev;
          return list[0]?.id || '';
        });
      } catch (err) {
        if (!silent) setError(extractApiError(err, 'Failed to fetch support tickets.'));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [roleFilter, statusFilter, search]
  );

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const loadThread = useCallback(async (ticketId, silent = false) => {
    if (!ticketId) {
      setThreadTicket(null);
      setMessages([]);
      return;
    }
    if (!silent) setThreadLoading(true);
    try {
      const res = await adminApi.listSupportTicketMessages(ticketId);
      setThreadTicket(res.data?.ticket || null);
      setMessages(res.data?.messages || []);
    } catch (err) {
      if (!silent) setError(extractApiError(err, 'Failed to load ticket conversation.'));
    } finally {
      if (!silent) setThreadLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setThreadTicket(null);
      setMessages([]);
      return undefined;
    }
    loadThread(selectedId, false);
    const timer = window.setInterval(() => {
      loadThread(selectedId, true);
      loadTickets(true);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [selectedId, loadThread, loadTickets]);

  useEffect(() => {
    if (messages.length > 0) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, selectedId]);

  const activeTicketSummary = tickets.find((t) => t.id === selectedId) || null;
  const activeTicket = activeTicketSummary
    ? { ...activeTicketSummary, ...(threadTicket || {}) }
    : threadTicket;
  const isClosed = activeTicket?.status === 'CLOSED';

  const handleSendReply = async (e) => {
    e.preventDefault();
    const text = replyDraft.trim();
    if (!text || !activeTicket?.id || isClosed || sending) return;

    setSending(true);
    setError('');
    try {
      await adminApi.postSupportTicketMessage(activeTicket.id, { message: text });
      setReplyDraft('');
      await Promise.all([loadThread(activeTicket.id, true), loadTickets(true)]);
    } catch (err) {
      setError(extractApiError(err, 'Failed to send reply.'));
      await loadThread(activeTicket.id, true);
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    if (!activeTicket?.id) return;
    if (
      nextStatus === 'CLOSED' &&
      !window.confirm(
        `Close ticket ${activeTicket.ticketNumber}? Once closed, neither Staff/Student nor Admin can send further replies.`
      )
    ) {
      return;
    }

    setUpdatingStatus(true);
    setError('');
    setNotice('');
    try {
      await adminApi.updateSupportTicket(activeTicket.id, {
        status: nextStatus,
        adminReply: null,
      });
      setNotice(
        nextStatus === 'CLOSED'
          ? `Ticket ${activeTicket.ticketNumber} closed and locked.`
          : `Ticket ${activeTicket.ticketNumber} marked as ${nextStatus}.`
      );
      await Promise.all([loadThread(activeTicket.id, true), loadTickets(true)]);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update ticket status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">
          Help &amp; Support Desk
        </h1>
        <p className="text-xs text-[#64748B]">
          Manage Staff &amp; Student support conversations, resolve issues, and lock closed tickets
        </p>
      </div>

      {/* Filters */}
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
          className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
        >
          <option value="">All Roles</option>
          <option value="STAFF">Staff</option>
          <option value="STUDENT">Student</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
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
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857]">
          <span className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 shrink-0" weight="fill" />
            <span>{notice}</span>
          </span>
          <button type="button" onClick={() => setNotice('')} className="font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 2-Pane Helpdesk Inbox & Conversation */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Pane: Ticket List */}
        <div className="prestige-card flex h-[560px] flex-col overflow-hidden rounded-xl lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E6E8EC] bg-[#FAF9F6] px-4 py-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0A2240]">
              Ticket Inbox ({tickets.length})
            </span>
          </div>

          <div
            data-lenis-prevent
            className="custom-scrollbar min-h-0 flex-1 divide-y divide-[#F1F3F6] overflow-y-auto overscroll-contain"
          >
            {loading ? (
              <p className="p-8 text-center text-xs text-[#64748B]">Loading support tickets...</p>
            ) : tickets.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#64748B]">
                No support tickets match your filters.
              </p>
            ) : (
              tickets.map((t) => {
                const isSelected = t.id === selectedId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? 'border-l-4 border-l-[#C89B3C] bg-[#FBF6EA]'
                        : 'hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-tabular text-[11px] font-bold text-[#8C6A22]">
                        {t.ticketNumber}
                      </span>
                      <StatusBadge label={t.status} tone={statusTone(t.status)} />
                    </div>
                    <p className="font-heading mt-1 line-clamp-1 text-xs font-bold text-[#0A2240]">
                      {t.subject}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-[#64748B]">{t.message}</p>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#64748B]">
                      <span>
                        <strong className="text-[#0A2240]">
                          {t.raisedByUser?.name || t.raisedById}
                        </strong>{' '}
                        • {t.raisedByRole}{' '}
                        {t.raisedByUser?.code ? `(${t.raisedByUser.code})` : ''}
                      </span>
                      {Number(t._count?.messages || 0) > 0 && (
                        <span className="font-tabular rounded-full border border-[#E6E8EC] bg-white px-1.5 py-0.5 font-semibold text-[#0A2240]">
                          {t._count.messages} msgs
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Threaded Conversation & Close Action */}
        <div className="prestige-card flex h-[560px] flex-col overflow-hidden rounded-xl lg:col-span-7">
          {!activeTicket ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-xs text-[#64748B]">
              <ChatCircleText className="mb-2 h-10 w-10 text-[#C89B3C]" weight="duotone" />
              <p className="font-heading text-sm font-semibold text-[#0A2240]">
                Select a Ticket from the Inbox
              </p>
              <p className="mt-1">View full conversation history, reply in real time, or close tickets.</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E8EC] bg-[#FAF9F6] px-5 py-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-tabular rounded bg-[#0A2240] px-2 py-0.5 text-[11px] font-bold text-[#E8CA7A]">
                      {activeTicket.ticketNumber}
                    </span>
                    <StatusBadge
                      label={activeTicket.status}
                      tone={statusTone(activeTicket.status)}
                    />
                    <span className="rounded border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-0.5 text-[10px] font-semibold text-[#8C6A22]">
                      {activeTicket.category}
                    </span>
                  </div>
                  <h2 className="font-heading mt-1.5 text-sm font-bold text-[#0A2240]">
                    {activeTicket.subject}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Raised by:{' '}
                    <strong className="text-[#0A2240]">
                      {activeTicket.raisedByUser?.name || activeTicket.raisedById}
                    </strong>{' '}
                    ({activeTicket.raisedByRole}{' '}
                    {activeTicket.raisedByUser?.code ? `• ${activeTicket.raisedByUser.code}` : ''})
                    {activeTicket.raisedByUser?.email
                      ? ` • ${activeTicket.raisedByUser.email}`
                      : ''}
                  </p>
                </div>

                {/* Status Actions */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {!isClosed && (
                    <>
                      <button
                        type="button"
                        disabled={updatingStatus || activeTicket.status === 'IN_PROGRESS'}
                        onClick={() => handleStatusChange('IN_PROGRESS')}
                        className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] font-semibold text-[#B45309] transition-colors hover:bg-amber-100 disabled:opacity-50"
                      >
                        In Progress
                      </button>
                      <button
                        type="button"
                        disabled={updatingStatus || activeTicket.status === 'RESOLVED'}
                        onClick={() => handleStatusChange('RESOLVED')}
                        className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1.5 text-[11px] font-semibold text-[#047857] transition-colors hover:bg-emerald-100 disabled:opacity-50"
                      >
                        Mark Resolved
                      </button>
                      <button
                        type="button"
                        disabled={updatingStatus}
                        onClick={() => handleStatusChange('CLOSED')}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#B91C1C] transition-colors hover:bg-rose-100 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" weight="bold" />
                        <span>Close Ticket</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Message Thread */}
              <div
                data-lenis-prevent
                className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#FAF9F6]/60 p-4"
              >
                {threadLoading ? (
                  <p className="py-12 text-center text-xs text-[#64748B]">Loading messages...</p>
                ) : messages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-[#64748B]">No messages yet.</p>
                ) : (
                  messages.map((m) => {
                    const isAdmin = m.senderRole === 'ADMIN';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs ${
                            isAdmin
                              ? 'rounded-br-xs bg-[#0A2240] text-white'
                              : 'rounded-bl-xs border border-[#E6D5A9] bg-white text-[#0A2240]'
                          }`}
                        >
                          <div
                            className={`mb-1 flex items-center justify-between gap-3 text-[10px] font-semibold ${
                              isAdmin ? 'text-[#E8CA7A]' : 'text-[#8C6A22]'
                            }`}
                          >
                            <span>
                              {m.senderName} ({m.senderRole})
                            </span>
                            <span className="font-tabular opacity-85">
                              {formatMessageTime(m.createdAt)}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">{m.message}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={threadEndRef} />
              </div>

              {/* Reply Composer or Closed Lock */}
              {isClosed ? (
                <div className="flex items-center gap-2.5 border-t border-[#FECACA] bg-[#FEF2F2] px-5 py-3.5 text-xs font-medium text-[#B91C1C]">
                  <LockKey className="h-4 w-4 shrink-0" weight="duotone" />
                  <span>
                    This ticket is closed and locked against further replies.
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleSendReply}
                  className="border-t border-[#E6E8EC] bg-white p-3.5"
                >
                  <div className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      required
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Write a reply as School Administration..."
                      className="flex-1 rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2 text-xs text-[#0A2240] focus:border-[#C89B3C] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sending || !replyDraft.trim()}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#0A2240] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-50"
                    >
                      <PaperPlaneRight className="h-4 w-4 text-[#E8CA7A]" weight="fill" />
                      <span>{sending ? 'Sending...' : 'Send'}</span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
