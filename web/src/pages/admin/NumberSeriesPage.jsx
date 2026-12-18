import { useEffect, useState } from 'react';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';

const EMPTY_FORM = {
  moduleName: '',
  prefix: '',
  currentNumber: 0,
  paddingLength: 4,
  suffix: '',
  isActive: true,
};

function computeNextPreview({ prefix, currentNumber, paddingLength, suffix }) {
  const next = Math.max(0, Number(currentNumber) || 0) + 1;
  const padded = String(next).padStart(Math.max(1, Number(paddingLength) || 1), '0');
  return `${prefix || ''}${padded}${suffix || ''}`;
}

export function NumberSeriesPage({ embedded = false } = {}) {
  const [seriesList, setSeriesList] = useState([]);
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

  const loadSeries = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listNumberSeries();
      setSeriesList(res.data?.series || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch number series.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSeries();
  }, []);

  const openAddModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      moduleName: item.moduleName,
      prefix: item.prefix,
      currentNumber: item.currentNumber,
      paddingLength: item.paddingLength,
      suffix: item.suffix || '',
      isActive: item.isActive,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        moduleName: form.moduleName,
        prefix: form.prefix,
        currentNumber: Number(form.currentNumber),
        paddingLength: Number(form.paddingLength),
        suffix: form.suffix,
        isActive: form.isActive,
      };
      if (editingItem) {
        await adminApi.updateNumberSeries(editingItem.id, payload);
      } else {
        await adminApi.createNumberSeries(payload);
      }
      setModalOpen(false);
      await loadSeries();
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to save number series.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await adminApi.deleteNumberSeries(deleteTarget.id);
      setDeleteTarget(null);
      await loadSeries();
    } catch (err) {
      setDeleteError(extractApiError(err, 'Unable to delete number series.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className={`flex flex-wrap items-center gap-3 ${embedded ? 'justify-end' : 'justify-between'}`}>
        {!embedded && (
          <div>
            <h1 className="font-heading text-lg font-bold text-[#0A2240]">Number Series</h1>
            <p className="text-xs text-[#64748B]">
              Configure auto-increment ID sequences for Staff, Payslips, Receipts, and Tickets
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Series</span>
        </button>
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
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Module</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Prefix</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Current Number</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Padding</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Suffix</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Next ID Preview</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    Loading number series...
                  </td>
                </tr>
              ) : seriesList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    No number series configured yet.
                  </td>
                </tr>
              ) : (
                seriesList.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-semibold text-[#0A2240]">{item.moduleName}</td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">{item.prefix}</td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">{item.currentNumber}</td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">{item.paddingLength}</td>
                    <td className="font-tabular px-4 py-3 text-[#64748B]">{item.suffix || '—'}</td>
                    <td className="font-tabular px-4 py-3 font-semibold text-[#0A2240]">
                      {item.nextPreview}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={item.isActive ? 'Active' : 'Inactive'}
                        tone={item.isActive ? 'success' : 'neutral'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                          title="Edit Series"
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
                          title="Delete Series"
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

      {/* Add / Edit Modal */}
      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Number Series' : 'Add Number Series'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Module Name * (e.g., STAFF, STUDENT, PAYSLIP)
            </label>
            <input
              type="text"
              required
              value={form.moduleName}
              onChange={(e) =>
                setForm((p) => ({ ...p, moduleName: e.target.value.toUpperCase() }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Prefix *</label>
              <input
                type="text"
                required
                placeholder="TCH-"
                value={form.prefix}
                onChange={(e) => setForm((p) => ({ ...p, prefix: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Suffix</label>
              <input
                type="text"
                value={form.suffix}
                onChange={(e) => setForm((p) => ({ ...p, suffix: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Current Number *
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.currentNumber}
                onChange={(e) => setForm((p) => ({ ...p, currentNumber: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Padding Length *
              </label>
              <input
                type="number"
                min={1}
                max={10}
                required
                value={form.paddingLength}
                onChange={(e) => setForm((p) => ({ ...p, paddingLength: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#F2E6CA] bg-[#FAF6EC] px-3 py-2 text-xs text-[#0B2545]">
            Next ID Preview:{' '}
            <span className="font-mono font-semibold">{computeNextPreview(form)}</span>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
              className="rounded border-slate-300"
            />
            <span>Series is active</span>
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
              {saving ? 'Saving...' : 'Save Series'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Number Series"
        message={`Are you sure you want to delete the '${deleteTarget?.moduleName}' series?`}
        loading={deleting}
        error={deleteError}
      />
    </section>
  );
}
