import { useCallback, useEffect, useState } from 'react';
import {
  ArrowSquareOut,
  Calendar,
  Newspaper,
  PencilSimple,
  Plus,
  Trash,
} from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';

const CATEGORIES = ['ALL', 'ACHIEVEMENT', 'EVENT', 'NEWS', 'SPORTS', 'ACADEMIC'];
const FORM_CATEGORIES = ['ACHIEVEMENT', 'EVENT', 'NEWS', 'SPORTS', 'ACADEMIC'];

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'EVENT',
  eventDate: new Date().toISOString().slice(0, 10),
  externalMediaUrl: '',
  isPublished: true,
};

function getYoutubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function StaffHappeningsPage() {
  const [happenings, setHappenings] = useState([]);
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [mediaFile, setMediaFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadHappenings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.listHappenings();
      setHappenings(res.data?.happenings || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load campus happenings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHappenings();
  }, [loadHappenings]);

  const openCreateModal = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      eventDate: new Date().toISOString().slice(0, 10),
    });
    setMediaFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditing(item);
    setForm({
      title: item.title || '',
      description: item.description || '',
      category: item.category || 'EVENT',
      eventDate: item.eventDate ? new Date(item.eventDate).toISOString().slice(0, 10) : '',
      externalMediaUrl: item.externalMediaUrl || '',
      isPublished: item.isPublished !== false,
    });
    setMediaFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setNotice('');
    try {
      if (editing) {
        await staffApi.updateHappening(editing.id, { ...form, file: mediaFile });
        setNotice('Happening updated.');
      } else {
        await staffApi.createHappening({ ...form, file: mediaFile });
        setNotice('Happening published.');
      }
      setModalOpen(false);
      await loadHappenings();
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to save happening.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setNotice('');
    try {
      await staffApi.deleteHappening(deleteTarget.id);
      setDeleteTarget(null);
      setNotice('Happening deleted.');
      await loadHappenings();
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete happening.'));
    } finally {
      setDeleting(false);
    }
  };

  const filtered = happenings.filter(
    (h) => category === 'ALL' || h.category === category
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Campus Happenings</h1>
          <p className="text-xs text-[#64748B]">
            Achievements, events, and campus news — share updates with students and faculty
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-[#E8CA7A] transition-colors hover:bg-[#13345E]"
        >
          <Plus className="h-4 w-4" />
          <span>Upload Happening</span>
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

      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              category === cat
                ? 'bg-[#0A2240] text-[#E8CA7A]'
                : 'border border-[#E6E8EC] bg-white text-[#0A2240] hover:border-[#C89B3C]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="prestige-card rounded-xl p-8 text-center text-xs text-[#64748B]">
          Loading happenings...
        </div>
      ) : filtered.length === 0 ? (
        <div className="prestige-card rounded-xl p-10 text-center">
          <Newspaper className="mx-auto h-10 w-10 text-[#94A3B8]" weight="duotone" />
          <p className="mt-2 text-sm font-semibold text-[#0A2240]">No happenings posted yet</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Share school events, classroom milestones, or competition highlights here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const ytEmbed = getYoutubeEmbedUrl(item.externalMediaUrl);
            const authorLabel =
              item.postedByRole === 'STAFF'
                ? `Faculty: ${item.postedByName || 'Teacher'}`
                : 'School Administration';

            return (
              <article
                key={item.id}
                className="prestige-card overflow-hidden rounded-xl"
              >
                {item.mediaType === 'IMAGE' && item.mediaUrl && (
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    className="h-52 w-full bg-[#FAF9F6] object-cover"
                  />
                )}
                {item.mediaType === 'VIDEO' && item.mediaUrl && (
                  <video controls className="h-52 w-full bg-black object-cover">
                    <source src={item.mediaUrl} />
                  </video>
                )}
                {ytEmbed && !item.mediaUrl && (
                  <iframe
                    src={ytEmbed}
                    title={item.title}
                    className="h-52 w-full"
                    allowFullScreen
                  />
                )}

                <div className="space-y-2.5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge label={item.category} tone="gold" />
                      <StatusBadge
                        label={authorLabel}
                        tone={item.postedByRole === 'STAFF' ? 'info' : 'navy'}
                      />
                    </div>
                    <span className="font-tabular flex items-center gap-1 text-[11px] text-[#64748B]">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(item.eventDate)}
                    </span>
                  </div>

                  <h3 className="font-heading text-sm font-bold text-[#0A2240]">{item.title}</h3>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[#334155]">
                    {item.description}
                  </p>

                  {item.externalMediaUrl && !ytEmbed && (
                    <a
                      href={item.externalMediaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C6A22] hover:underline"
                    >
                      <ArrowSquareOut className="h-3.5 w-3.5" />
                      <span>Open Reference Link</span>
                    </a>
                  )}

                  {item.isOwner && (
                    <div className="flex items-center justify-end gap-2 border-t border-[#F1F3F6] pt-2.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6E8EC] px-2.5 py-1 text-[11px] font-semibold text-[#0A2240] hover:border-[#C89B3C]"
                      >
                        <PencilSimple className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C]"
                      >
                        <Trash className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Your Happening' : 'Upload Campus Happening'}
      >
        <form onSubmit={handleSave} className="space-y-3">
          {formError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Title</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
              >
                {FORM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Event Date</label>
              <input
                type="date"
                value={form.eventDate}
                onChange={(e) => setForm((p) => ({ ...p, eventDate: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Description</label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Image or Short Video (max 15 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#64748B] file:mr-2 file:rounded-lg file:border-0 file:bg-[#0A2240] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#E8CA7A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              External / YouTube Link (Optional)
            </label>
            <input
              type="url"
              value={form.externalMediaUrl}
              onChange={(e) => setForm((p) => ({ ...p, externalMediaUrl: e.target.value }))}
              placeholder="https://..."
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-[#E8CA7A] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Publish Happening'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Happening"
        message={`Delete "${deleteTarget?.title || 'this happening'}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </section>
  );
}
