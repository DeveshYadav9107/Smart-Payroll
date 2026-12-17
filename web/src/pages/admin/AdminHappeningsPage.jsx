import { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Edit2,
  ExternalLink,
  Image as ImageIcon,
  Newspaper,
  Plus,
  Trash2,
  Video,
} from 'lucide-react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';
import { ModalShell } from '../../components/ModalShell.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function toInputDate(value) {
  if (!value) return new Date().toISOString().slice(0, 10);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'ACHIEVEMENT',
  eventDate: new Date().toISOString().slice(0, 10),
  externalMediaUrl: '',
  isPublished: true,
};

export function AdminHappeningsPage() {
  const [happenings, setHappenings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadHappenings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listHappenings();
      setHappenings(res.data?.happenings || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch happenings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHappenings();
  }, [loadHappenings]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      title: item.title || '',
      description: item.description || '',
      category: item.category || 'ACHIEVEMENT',
      eventDate: toInputDate(item.eventDate),
      externalMediaUrl: item.externalMediaUrl || '',
      isPublished: Boolean(item.isPublished),
    });
    setFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0];
    setFormError('');
    if (!picked) {
      setFile(null);
      return;
    }
    const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(picked.type);
    const isVideo = ['video/mp4', 'video/webm'].includes(picked.type);
    if (!isImage && !isVideo) {
      setFormError('Allowed media types: PNG, JPEG, WEBP, MP4, WEBM.');
      e.target.value = '';
      return;
    }
    if (isImage && picked.size > 10 * 1024 * 1024) {
      setFormError('Images must be 10 MB or smaller.');
      e.target.value = '';
      return;
    }
    if (isVideo && picked.size > 25 * 1024 * 1024) {
      setFormError('Videos must be 25 MB or smaller.');
      e.target.value = '';
      return;
    }
    setFile(picked);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...form,
        file,
      };
      if (editing) {
        const res = await adminApi.updateHappening(editing.id, payload);
        setNotice(res.message || 'Happening updated.');
      } else {
        const res = await adminApi.createHappening(payload);
        setNotice(res.message || 'Happening published.');
      }
      setModalOpen(false);
      await loadHappenings();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save happening.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete happening "${item.title}"?`)) return;
    setError('');
    try {
      const res = await adminApi.deleteHappening(item.id);
      setNotice(res.message || 'Happening deleted.');
      await loadHappenings();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete happening.'));
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">School Happenings &amp; Achievements</h1>
          <p className="text-xs text-slate-500">
            Publish school milestones, event photos, videos, and campus news to the Student
            Happenings feed
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663]"
        >
          <Plus className="h-4 w-4 text-[#DEBF81]" />
          Add Happening
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-8 text-center text-sm text-slate-500">
          Loading campus happenings...
        </div>
      ) : happenings.length === 0 ? (
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-8 text-center text-sm text-slate-500">
          <Newspaper className="mx-auto mb-2 h-7 w-7 text-slate-300" />
          No happenings added yet. Click &ldquo;Add Happening&rdquo; to share your first school
          achievement or event.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {happenings.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E9F2] bg-white shadow-xs"
            >
              <div>
                {item.mediaType === 'IMAGE' && item.mediaUrl && (
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    className="h-44 w-full object-cover"
                  />
                )}
                {item.mediaType === 'VIDEO' && item.mediaUrl && (
                  <video src={item.mediaUrl} controls className="h-44 w-full bg-black" />
                )}

                <div className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge label={item.category} tone="gold" />
                    <StatusBadge
                      label={item.isPublished ? 'PUBLISHED' : 'DRAFT'}
                      tone={item.isPublished ? 'success' : 'neutral'}
                    />
                  </div>
                  <h2 className="mt-2.5 text-sm font-bold text-[#0B2545]">{item.title}</h2>
                  <p className="mt-1 line-clamp-3 text-xs text-slate-600">{item.description}</p>
                  <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(item.eventDate)}
                  </p>
                  {item.externalMediaUrl && (
                    <a
                      href={item.externalMediaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 block truncate text-[11px] font-medium text-[#85662D] hover:underline"
                    >
                      <ExternalLink className="mr-1 inline h-3 w-3" />
                      {item.externalMediaUrl}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-[#FAF6EC]/40 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E9F2] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B2545] hover:bg-[#FAF6EC]"
                >
                  <Edit2 className="h-3 w-3" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Happening' : 'Create Happening'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. RMS Under-17 Cricket Team Wins District Trophy"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm"
              >
                <option value="ACHIEVEMENT">ACHIEVEMENT</option>
                <option value="EVENT">EVENT</option>
                <option value="SPORTS">SPORTS</option>
                <option value="ACADEMIC">ACADEMIC</option>
                <option value="NEWS">NEWS</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Event Date *
              </label>
              <input
                type="date"
                required
                value={form.eventDate}
                onChange={(e) => setForm((p) => ({ ...p, eventDate: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Description *
              </label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Upload Image (max 10 MB) or Video (max 25 MB)
              </label>
              <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#C5A059] bg-[#FAF6EC]/40 p-3">
                <ImageIcon className="h-4 w-4 shrink-0 text-[#85662D]" />
                <Video className="h-4 w-4 shrink-0 text-[#85662D]" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                  onChange={handleFileChange}
                  className="w-full text-xs text-slate-600"
                />
              </div>
              {file && (
                <p className="mt-1 text-[11px] font-medium text-emerald-700">
                  Selected: {file.name}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                External Video URL (YouTube, optional)
              </label>
              <input
                type="url"
                value={form.externalMediaUrl}
                onChange={(e) => setForm((p) => ({ ...p, externalMediaUrl: e.target.value }))}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-[#0B2545]">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
                className="h-4 w-4 accent-[#0B2545]"
              />
              Publish immediately to Student Happenings feed
            </label>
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
              {saving ? 'Uploading & Saving...' : editing ? 'Update Happening' : 'Publish Happening'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
