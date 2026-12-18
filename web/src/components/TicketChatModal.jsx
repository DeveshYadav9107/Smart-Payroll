import { useCallback, useEffect, useRef, useState } from 'react';
import { LockKey, PaperPlaneRight } from '@phosphor-icons/react';
import { extractApiError } from '../api/authApi.js';
import { ModalShell } from './ModalShell.jsx';
import { StatusBadge } from './StatusBadge.jsx';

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

function statusTone(status) {
  if (status === 'CLOSED') return 'danger';
  if (status === 'RESOLVED') return 'success';
  if (status === 'IN_PROGRESS') return 'warning';
  return 'info';
}

export function TicketChatModal({
  isOpen,
  onClose,
  ticket,
  currentUserRole,
  fetchMessages,
  postMessage,
  onTicketUpdated,
}) {
  const [ticketInfo, setTicketInfo] = useState(ticket || null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const threadEndRef = useRef(null);

  useEffect(() => {
    setTicketInfo(ticket || null);
    setDraft('');
    setError('');
  }, [ticket]);

  const loadThread = useCallback(
    async (silent = false) => {
      if (!ticket?.id || !fetchMessages) return;
      if (!silent) setLoading(true);
      try {
        const res = await fetchMessages(ticket.id);
        if (res.data?.ticket) {
          setTicketInfo((prev) => ({ ...(prev || {}), ...res.data.ticket }));
        }
        setMessages(res.data?.messages || []);
      } catch (err) {
        if (!silent) {
          setError(extractApiError(err, 'Unable to load ticket conversation.'));
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [ticket?.id, fetchMessages]
  );

  useEffect(() => {
    if (!isOpen || !ticket?.id) return undefined;
    loadThread(false);
    const timer = window.setInterval(() => {
      loadThread(true);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isOpen, ticket?.id, loadThread]);

  useEffect(() => {
    if (isOpen && messages.length > 0) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [isOpen, messages.length]);

  const activeTicket = ticketInfo || ticket;
  const isClosed = activeTicket?.status === 'CLOSED';

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || isClosed || sending || !activeTicket?.id) return;

    setError('');
    setSending(true);
    try {
      const res = await postMessage(activeTicket.id, { message: text });
      setDraft('');
      if (res.data?.ticket) {
        setTicketInfo((prev) => ({ ...(prev || {}), ...res.data.ticket }));
        onTicketUpdated?.(res.data.ticket);
      }
      await loadThread(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to send reply.'));
      await loadThread(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={
        activeTicket
          ? `${activeTicket.ticketNumber} — ${activeTicket.subject}`
          : 'Support Ticket Conversation'
      }
      subtitle={
        activeTicket
          ? `Category: ${activeTicket.category}`
          : undefined
      }
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Ticket Status Bar */}
        {activeTicket && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#0A2240]">Ticket Status:</span>
              <StatusBadge label={activeTicket.status} tone={statusTone(activeTicket.status)} />
            </div>
            <span className="text-[11px] text-[#64748B]">
              {isClosed ? 'Locked for new replies' : 'Auto-refreshes every 6s'}
            </span>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        {/* Threaded Messages */}
        <div
          data-lenis-prevent
          className="custom-scrollbar max-h-[45vh] min-h-[220px] space-y-3 overflow-y-auto overscroll-contain rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-4"
        >
          {loading ? (
            <p className="py-12 text-center text-xs text-[#64748B]">Loading conversation...</p>
          ) : messages.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#64748B]">No messages recorded yet.</p>
          ) : (
            messages.map((m) => {
              const isSelf = m.senderRole === currentUserRole;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs ${
                      isSelf
                        ? 'rounded-br-xs bg-[#0A2240] text-white'
                        : 'rounded-bl-xs border border-[#E6D5A9] bg-white text-[#0A2240]'
                    }`}
                  >
                    <div
                      className={`mb-1 flex items-center justify-between gap-3 text-[10px] font-semibold ${
                        isSelf ? 'text-[#E8CA7A]' : 'text-[#8C6A22]'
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

        {/* Reply Box or Closed Lock Banner */}
        {isClosed ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]">
            <LockKey className="h-4 w-4 shrink-0" weight="duotone" />
            <span>This ticket is closed and no longer accepts replies.</span>
          </div>
        ) : (
          <form onSubmit={handleSend} className="space-y-2.5 border-t border-[#F1F3F6] pt-3">
            <label className="block text-xs font-semibold text-[#0A2240]">Write a Reply</label>
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                required
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your message clearly..."
                className="flex-1 rounded-xl border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240] placeholder:text-[#64748B] focus:border-[#C89B3C] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#0A2240] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-50"
              >
                <PaperPlaneRight className="h-4 w-4 text-[#E8CA7A]" weight="fill" />
                <span>{sending ? 'Sending...' : 'Send'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalShell>
  );
}
