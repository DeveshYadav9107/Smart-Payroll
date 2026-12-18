import { useCallback, useEffect, useState } from 'react';
import {
  Buildings,
  Camera,
  CheckCircle,
  Envelope,
  PencilSimple,
  Phone,
  Plus,
  Trash,
  UserCheck,
} from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';
import { ModalShell } from '../../components/ModalShell.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

const EMPTY_FORM = {
  name: '',
  roleBadge: 'DIRECTOR',
  designation: '',
  department: '',
  email: '',
  phone: '',
  officeHours: '',
  displayOrder: '1',
  isActive: true,
};

function initialsOf(name) {
  return String(name || 'A')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function AdminAuthoritiesPage() {
  const [authorities, setAuthorities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [uploadingId, setUploadingId] = useState('');

  const loadAuthorities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listAuthorities();
      setAuthorities(res.data?.authorities || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch school authorities.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuthorities();
  }, [loadAuthorities]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      displayOrder: String(authorities.length + 1),
    });
    setPhotoFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name || '',
      roleBadge: item.roleBadge || 'DIRECTOR',
      designation: item.designation || '',
      department: item.department || '',
      email: item.email || '',
      phone: item.phone || '',
      officeHours: item.officeHours || '',
      displayOrder: String(item.displayOrder ?? 0),
      isActive: Boolean(item.isActive),
    });
    setPhotoFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: form.name.trim(),
        roleBadge: form.roleBadge.trim().toUpperCase(),
        designation: form.designation.trim(),
        department: form.department.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        officeHours: form.officeHours.trim() || null,
        displayOrder: Number(form.displayOrder || 0),
        isActive: Boolean(form.isActive),
      };

      if (editing) {
        await adminApi.updateAuthority(editing.id, payload);
        if (photoFile) {
          await adminApi.uploadAuthorityPhoto(editing.id, photoFile);
        }
        setNotice('School authority updated.');
      } else {
        const res = await adminApi.createAuthority(payload);
        const created = res.data?.authority;
        if (created && photoFile) {
          try {
            await adminApi.uploadAuthorityPhoto(created.id, photoFile);
          } catch {
            // Record created cleanly even if optional photo failed
          }
        }
        setNotice('School authority created.');
      }

      setModalOpen(false);
      await loadAuthorities();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save authority.'));
    } finally {
      setSaving(false);
    }
  };

  const handleInlinePhotoUpload = async (id, file) => {
    if (!file) return;
    setUploadingId(id);
    setError('');
    try {
      const res = await adminApi.uploadAuthorityPhoto(id, file);
      setNotice(res.message || 'Authority photo updated.');
      await loadAuthorities();
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload authority photo.'));
    } finally {
      setUploadingId('');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete authority "${item.name}"?`)) return;
    setError('');
    try {
      await adminApi.deleteAuthority(item.id);
      setNotice('School authority deleted.');
      await loadAuthorities();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete authority.'));
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">School Authorities &amp; Heads</h1>
          <p className="text-xs text-[#64748B]">
            Configure leadership cards shown in &ldquo;Know Your Authorities &amp; My
            Teachers&rdquo; on Student Portals
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus className="h-4 w-4 text-[#E8CA7A]" />
          Add School Authority
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm text-[#047857]">
          <span className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 shrink-0" weight="fill" />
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
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="prestige-card rounded-xl p-8 text-center text-sm text-[#64748B]">
          Loading school authorities...
        </div>
      ) : authorities.length === 0 ? (
        <div className="prestige-card rounded-xl p-8 text-center text-sm text-[#64748B]">
          <UserCheck className="mx-auto mb-2 h-7 w-7 text-slate-300" />
          No school authorities configured yet.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {authorities.map((item) => (
            <div
              key={item.id}
              className="prestige-card flex flex-col overflow-hidden rounded-xl"
            >
              <div className="relative flex flex-col items-center pt-5 pb-4">
                <div className="absolute top-3 left-3">
                  <StatusBadge label={`#${item.displayOrder}`} tone="neutral" />
                </div>
                <div className="absolute top-3 right-3">
                  <StatusBadge
                    label={item.isActive ? 'ACTIVE' : 'HIDDEN'}
                    tone={item.isActive ? 'success' : 'neutral'}
                  />
                </div>

                {item.photoUrl ? (
                  <img
                    src={item.photoUrl}
                    alt={item.name}
                    className="h-24 w-24 rounded-full border-2 border-[#C89B3C] object-cover shadow-sm"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#C89B3C] bg-[#0A2240] text-xl font-bold text-[#E8CA7A] shadow-sm">
                    {initialsOf(item.name)}
                  </div>
                )}

                <label className="mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E6D5A9] bg-[#FBF6EA] px-2.5 py-1 text-[11px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]">
                  <Camera className="h-3 w-3 text-[#8C6A22]" weight="duotone" />
                  <span>{uploadingId === item.id ? 'Uploading...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingId === item.id}
                    onChange={(e) => {
                      const picked = e.target.files?.[0];
                      e.target.value = '';
                      handleInlinePhotoUpload(item.id, picked);
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="border-y border-[#E6D5A9] bg-[#FBF6EA] px-3 py-2 text-center text-xs font-bold uppercase tracking-wider text-[#0A2240]">
                {item.roleBadge}
              </div>

              <div className="flex-1 space-y-1.5 p-4 text-xs">
                <p className="font-heading text-sm font-bold text-[#0A2240]">{item.name}</p>
                <p className="font-medium text-[#334155]">{item.designation}</p>
                {item.department && (
                  <p className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                    <Buildings className="h-3.5 w-3.5 shrink-0 text-[#C89B3C]" weight="duotone" />
                    <span>{item.department}</span>
                  </p>
                )}
                {item.email && (
                  <p className="flex items-center gap-1.5 text-[11px] text-[#334155]">
                    <Envelope className="h-3.5 w-3.5 shrink-0 text-[#C89B3C]" weight="duotone" />
                    <span className="truncate">{item.email}</span>
                  </p>
                )}
                {item.phone && (
                  <p className="flex items-center gap-1.5 text-[11px] text-[#334155]">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#C89B3C]" weight="duotone" />
                    <span className="font-tabular">{item.phone}</span>
                  </p>
                )}
                {item.officeHours && (
                  <p className="text-[11px] text-[#64748B]">Hours: {item.officeHours}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#F1F3F6] bg-[#FAF9F6] px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6E8EC] bg-white px-2.5 py-1 text-xs font-semibold text-[#0A2240] transition-colors hover:bg-[#FBF6EA]"
                >
                  <PencilSimple className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 py-1 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                >
                  <Trash className="h-3.5 w-3.5" />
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
        title={editing ? `Edit Authority — ${editing.name}` : 'Add School Authority'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Mr. Surender Singh"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Role Banner Badge *
              </label>
              <input
                type="text"
                required
                value={form.roleBadge}
                onChange={(e) => setForm((p) => ({ ...p, roleBadge: e.target.value }))}
                placeholder="DIRECTOR / PRINCIPAL / COORDINATOR"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm uppercase"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Designation *
              </label>
              <input
                type="text"
                required
                value={form.designation}
                onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
                placeholder="e.g. Director, RMS Group of Institutions"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Department / Campus Scope
              </label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                placeholder="e.g. Sulkha Campus, Rewari"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Office Hours
              </label>
              <input
                type="text"
                value={form.officeHours}
                onChange={(e) => setForm((p) => ({ ...p, officeHours: e.target.value }))}
                placeholder="Mon–Sat, 9:00 AM – 2:00 PM"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Display Order
              </label>
              <input
                type="number"
                min="0"
                value={form.displayOrder}
                onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Profile Photo (Optional, max 3 MB)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-1.5 text-xs"
              />
            </div>

            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-[#0B2545]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="h-4 w-4 accent-[#0B2545]"
              />
              Show actively on Student Portals
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editing ? 'Update Authority' : 'Create Authority'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
