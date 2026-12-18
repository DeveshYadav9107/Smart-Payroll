import { useCallback, useEffect, useState } from 'react';
import { Bell, Plus, PushPin, Trash } from '@phosphor-icons/react';
import { adminApi } from '../../../api/adminApi.js';
import { extractApiError } from '../../../api/authApi.js';
import { StatusBadge } from '../../../components/StatusBadge.jsx';
import { ModalShell } from '../../../components/ModalShell.jsx';

export function NotificationsTab() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [audience, setAudience] = useState('ALL_STUDENTS'); // GLOBAL | ALL_STUDENTS | ALL_STAFF | CLASS
  const [form, setForm] = useState({
    title: '',
    message: '',
    targetClass: '',
    targetSubject: '',
    category: 'GENERAL',
    isPinned: false,
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listNotifications();
      setNotifications(res.data?.notifications || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch notifications.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    setNotice('');
    try {
      const payload = {
        title: form.title,
        message: form.message,
        category: form.category || 'GENERAL',
        isGlobal: audience === 'GLOBAL',
        targetRole:
          audience === 'GLOBAL' ? null : audience === 'ALL_STAFF' ? 'STAFF' : 'STUDENT',
        targetClass: audience === 'CLASS' ? form.targetClass : null,
        targetSubject: audience === 'CLASS' && form.targetSubject.trim() ? form.targetSubject.trim() : null,
        isPinned: Boolean(form.isPinned),
      };
      await adminApi.createNotification(payload);
      setModalOpen(false);
      setForm({
        title: '',
        message: '',
        targetClass: '',
        targetSubject: '',
        category: 'GENERAL',
        isPinned: false,
      });
      setNotice('Notification broadcast sent.');
      await loadNotifications();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to send notification.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setNotice('');
    try {
      await adminApi.deleteNotification(id);
      setNotice('Notification deleted.');
      await loadNotifications();
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete notification.'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus size={16} weight="bold" />
          <span>Broadcast Notification</span>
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

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            No notifications sent yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-4 shadow-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FBF6EA] text-[#8C6A22]">
                    <Bell size={14} weight="duotone" />
                  </span>
                  <h3 className="text-sm font-semibold text-[#0A2240]">{n.title}</h3>
                  {n.isPinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0A2240] px-2 py-0.5 text-[10px] font-bold text-[#DFB963]">
                      <PushPin size={12} weight="fill" />
                      PINNED
                    </span>
                  )}
                  <StatusBadge label={n.category || 'GENERAL'} tone="gold" />
                  <StatusBadge
                    label={
                      n.isGlobal
                        ? 'Global'
                        : n.targetClass
                          ? `Class ${n.targetClass}`
                          : n.targetRole || 'Targeted'
                    }
                    tone={n.isGlobal ? 'success' : 'neutral'}
                  />
                  {n.targetSubject && <StatusBadge label={n.targetSubject} tone="navy" />}
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
                <p className="text-[11px] text-slate-400">
                  Posted by {n.postedByName || 'Administration'} •{' '}
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(n.id)}
                className="rounded-md border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                title="Delete Notification"
              >
                <Trash size={14} weight="regular" />
              </button>
            </div>
          ))
        )}
      </div>

      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Broadcast Notification"
      >
        <form onSubmit={handleBroadcast} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Audience *</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="GLOBAL">Global (Everyone)</option>
                <option value="ALL_STUDENTS">All Students</option>
                <option value="ALL_STAFF">All Staff</option>
                <option value="CLASS">Specific Class</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="GENERAL">General</option>
                <option value="EXAM">Exam</option>
                <option value="MARKS">Marks</option>
                <option value="SCHOLARSHIP">Scholarship</option>
                <option value="FEE">Fee</option>
                <option value="EVENT">Event</option>
              </select>
            </div>
          </div>

          {audience === 'CLASS' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Target Class *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Class 10"
                  value={form.targetClass}
                  onChange={(e) => setForm((p) => ({ ...p, targetClass: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Subject (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Physics"
                  value={form.targetSubject}
                  onChange={(e) => setForm((p) => ({ ...p, targetSubject: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-medium text-[#0B2545]">
            <input
              type="checkbox"
              checked={form.isPinned}
              onChange={(e) => setForm((p) => ({ ...p, isPinned: e.target.checked }))}
              className="h-4 w-4 accent-[#0B2545]"
            />
            Pin this announcement to top of student/staff feed
          </label>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Message *</label>
            <textarea
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {saving ? 'Sending...' : 'Send Broadcast'}
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
