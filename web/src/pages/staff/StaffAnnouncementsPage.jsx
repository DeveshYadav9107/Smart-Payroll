import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Plus,
  PushPin,
  ShieldCheck,
  Trash,
  Warning,
} from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { ModalShell } from '../../components/ModalShell.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

export function StaffAnnouncementsPage() {
  const [assignments, setAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    assignmentId: '',
    category: 'GENERAL',
    title: '',
    message: '',
    isPinned: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [assignRes, annRes] = await Promise.all([
        staffApi.listMyMarkAssignments(),
        staffApi.listAnnouncements(),
      ]);
      const list = assignRes.data?.assignments || [];
      setAssignments(list);
      setAnnouncements(annRes.data?.announcements || []);
      setForm((prev) => ({
        ...prev,
        assignmentId: prev.assignmentId || list[0]?.id || '',
      }));
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch announcements.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const picked = assignments.find((a) => a.id === form.assignmentId);
    if (!picked) {
      setFormError('Select one of your assigned classes and subjects.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const res = await staffApi.createAnnouncement({
        title: form.title.trim(),
        message: form.message.trim(),
        className: picked.className,
        section: picked.section,
        subject: picked.subject,
        category: form.category,
        isPinned: form.isPinned,
      });
      setModalOpen(false);
      setForm((p) => ({ ...p, title: '', message: '', isPinned: false }));
      setNotice(res.message || 'Class/subject announcement posted.');
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to post announcement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    setError('');
    try {
      await staffApi.deleteAnnouncement(id);
      setNotice('Announcement deleted.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete announcement.'));
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Class &amp; Subject Announcements</h1>
          <p className="text-xs text-[#64748B]">
            Post updates exclusively for your assigned classes and subjects, and view campus
            notices
          </p>
        </div>

        <button
          type="button"
          disabled={assignments.length === 0}
          onClick={() => {
            setFormError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4 text-[#E8CA7A]" />
          Post Announcement
        </button>
      </div>

      {assignments.length === 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#B45309]">
          <Warning className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" weight="fill" />
          <div>
            <p className="font-bold">Subject Assignment Required</p>
            <p className="mt-0.5">
              Only teachers with assigned classes/subjects can post class announcements. Please
              ask Administration to assign your subjects.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A2240]">
              <ShieldCheck className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
              Authorized Target Scopes:
            </span>
            {assignments.map((a) => (
              <span
                key={a.id}
                className="rounded-full border border-[#E6D5A9] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0A2240]"
              >
                {a.className}-{a.section} • {a.subject}
              </span>
            ))}
          </div>
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
            Loading announcements...
          </div>
        ) : announcements.length === 0 ? (
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
            No announcements available yet.
          </div>
        ) : (
          announcements.map((a) => (
            <div
              key={a.id}
              className="prestige-card flex items-start justify-between gap-4 rounded-xl border-l-4 border-l-[#C89B3C] p-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
                    <Bell className="h-3.5 w-3.5" weight="duotone" />
                  </span>
                  <h2 className="font-heading text-sm font-bold text-[#0A2240]">{a.title}</h2>
                  {a.isPinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0A2240] px-2 py-0.5 text-[10px] font-bold text-[#E8CA7A]">
                      <PushPin className="h-3 w-3" weight="fill" />
                      PINNED
                    </span>
                  )}
                  <StatusBadge label={a.category || 'GENERAL'} tone="navy" />
                  {a.targetClass && (
                    <StatusBadge label={`Class ${a.targetClass}`} tone="gold" />
                  )}
                  {a.targetSubject && <StatusBadge label={a.targetSubject} tone="success" />}
                  {a.isGlobal && <StatusBadge label="School-Wide" tone="success" />}
                </div>
                <p className="whitespace-pre-line text-xs text-slate-600">{a.message}</p>
                <p className="text-[11px] text-slate-400">
                  Posted by {a.postedByName || 'Administration'} •{' '}
                  {new Date(a.createdAt).toLocaleString()}
                </p>
              </div>

              {a.isMine && (
                <button
                  type="button"
                  onClick={() => handleDelete(a.id)}
                  className="rounded-md border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  title="Delete My Announcement"
                >
                  <Trash className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Post Class / Subject Announcement"
        subtitle="Visible strictly to students of your assigned class"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
              Assigned Class &amp; Subject *
            </label>
            <select
              required
              value={form.assignmentId}
              onChange={(e) => setForm((p) => ({ ...p, assignmentId: e.target.value }))}
              className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm"
            >
              {assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.className} (Sec {a.section}) — {a.subject} [{a.academicYear}]
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm"
              >
                <option value="GENERAL">General</option>
                <option value="MARKS">Marks Update</option>
                <option value="EXAM">Exam / Syllabus</option>
                <option value="EVENT">Event</option>
                <option value="SCHOLARSHIP">Scholarship</option>
                <option value="FEE">Fee</option>
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[#0B2545]">
                <input
                  type="checkbox"
                  checked={form.isPinned}
                  onChange={(e) => setForm((p) => ({ ...p, isPinned: e.target.checked }))}
                  className="h-4 w-4 accent-[#0B2545]"
                />
                Pin announcement to top
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Unit Test 2 Syllabus & Formula Sheet"
              className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Message *</label>
            <textarea
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {saving ? 'Posting...' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
