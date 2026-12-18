import { useCallback, useEffect, useState } from 'react';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { holidayApi } from '../../api/holidayApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';

const HOLIDAY_TYPES = ['NATIONAL', 'REGIONAL', 'ACADEMIC', 'RESTRICTED', 'OTHER'];

const EMPTY_FORM = {
  title: '',
  date: '',
  type: 'NATIONAL',
  description: '',
  isOptional: false,
};

function formatDate(dateValue) {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function HolidaysPage({ embedded = false } = {}) {
  const currentYear = new Date().getFullYear();
  const [yearFilter, setYearFilter] = useState(String(currentYear));
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadHolidays = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await holidayApi.listHolidays(
        yearFilter ? { year: Number(yearFilter) } : {}
      );
      setHolidays(res.data?.holidays || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch holidays.'));
    } finally {
      setLoading(false);
    }
  }, [yearFilter]);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  const openAddModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      date: new Date(item.date).toISOString().slice(0, 10),
      type: item.type,
      description: item.description || '',
      isOptional: item.isOptional,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editingItem) {
        await holidayApi.updateHoliday(editingItem.id, form);
      } else {
        await holidayApi.createHoliday(form);
      }
      setModalOpen(false);
      await loadHolidays();
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to save holiday.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await holidayApi.deleteHoliday(deleteTarget.id);
      setDeleteTarget(null);
      await loadHolidays();
    } catch (err) {
      setDeleteError(extractApiError(err, 'Unable to delete holiday.'));
    } finally {
      setDeleting(false);
    }
  };

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2];

  return (
    <section className="space-y-5">
      <div className={`flex flex-wrap items-center gap-3 ${embedded ? 'justify-end' : 'justify-between'}`}>
        {!embedded && (
          <div>
            <h1 className="font-heading text-lg font-bold text-[#0A2240]">Holidays</h1>
            <p className="text-xs text-[#64748B]">
              Maintain annual institutional holiday schedule
            </p>
          </div>
        )}

        <div className="flex items-center gap-2">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240] focus:border-[#C89B3C] focus:outline-none"
          >
            <option value="">All Years</option>
            {yearOptions.map((yr) => (
              <option key={yr} value={String(yr)}>
                {yr}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Holiday</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="prestige-card overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FAF9F6] text-[#0A2240]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Title</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Optional</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Description</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Loading holidays...
                  </td>
                </tr>
              ) : holidays.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No holidays found for the selected filter.
                  </td>
                </tr>
              ) : (
                holidays.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF9F6]">
                    <td className="font-tabular px-4 py-3 font-medium text-[#0A2240]">
                      {formatDate(item.date)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A2240]">{item.title}</td>
                    <td className="px-4 py-3 text-[#334155]">{item.type}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={item.isOptional ? 'Optional' : 'Mandatory'}
                        tone={item.isOptional ? 'warning' : 'neutral'}
                      />
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">{item.description || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                          title="Edit Holiday"
                        >
                          <PencilSimple className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(item);
                          }}
                          className="rounded-md border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                          title="Delete Holiday"
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
        title={editingItem ? 'Edit Holiday' : 'Add Holiday'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Type *</label>
              <select
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                {HOLIDAY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={form.isOptional}
              onChange={(e) => setForm((p) => ({ ...p, isOptional: e.target.checked }))}
              className="rounded border-slate-300"
            />
            <span>Optional / Restricted Holiday</span>
          </label>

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
              {saving ? 'Saving...' : 'Save Holiday'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Holiday"
        message={`Are you sure you want to delete '${deleteTarget?.title}'?`}
        loading={deleting}
        error={deleteError}
      />
    </section>
  );
}
