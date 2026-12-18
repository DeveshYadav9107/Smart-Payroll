import { useCallback, useEffect, useState } from 'react';
import { MagnifyingGlass, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';

const EMPTY_FORM = {
  name: '',
  code: '',
  headName: '',
  description: '',
  isActive: true,
};

export function DepartmentsPage({ embedded = false } = {}) {
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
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

  const loadDepartments = useCallback(async (searchTerm = '') => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listDepartments(
        searchTerm.trim() ? { search: searchTerm.trim() } : {}
      );
      setDepartments(res.data?.departments || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch departments.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadDepartments(search);
  };

  const openAddModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      code: item.code,
      headName: item.headName || '',
      description: item.description || '',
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
      if (editingItem) {
        await adminApi.updateDepartment(editingItem.id, form);
      } else {
        await adminApi.createDepartment(form);
      }
      setModalOpen(false);
      await loadDepartments(search);
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to save department.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await adminApi.deleteDepartment(deleteTarget.id);
      setDeleteTarget(null);
      await loadDepartments(search);
    } catch (err) {
      setDeleteError(extractApiError(err, 'Unable to delete department.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className={`flex flex-wrap items-center gap-3 ${embedded ? 'justify-end' : 'justify-between'}`}>
        {!embedded && (
          <div>
            <h1 className="font-heading text-lg font-bold text-[#0A2240]">Departments</h1>
            <p className="text-xs text-[#64748B]">
              Manage school departments and view live employee allocations
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Department</span>
        </button>
      </div>

      <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2">
        <div className="relative flex-1 sm:max-w-xs">
          <MagnifyingGlass className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#8C6A22]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, code, or head..."
            className="w-full rounded-lg border border-[#E6E8EC] bg-white py-2 pr-3 pl-9 text-xs focus:border-[#C89B3C] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg border border-[#E6E8EC] bg-white px-4 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
        >
          Search
        </button>
      </form>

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
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Name</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Code</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Head</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Employees</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Loading departments...
                  </td>
                </tr>
              ) : departments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No departments found.
                  </td>
                </tr>
              ) : (
                departments.map((dept) => (
                  <tr key={dept.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-semibold text-[#0A2240]">{dept.name}</td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">{dept.code}</td>
                    <td className="px-4 py-3 text-[#64748B]">{dept.headName || '—'}</td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">{dept._count?.employees ?? 0}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={dept.isActive ? 'Active' : 'Inactive'}
                        tone={dept.isActive ? 'success' : 'neutral'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(dept)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                          title="Edit Department"
                        >
                          <PencilSimple className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(dept);
                          }}
                          className="rounded-md border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                          title="Delete Department"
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
        title={editingItem ? 'Edit Department' : 'Add Department'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Department Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Code *</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) =>
                  setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Department Head
            </label>
            <input
              type="text"
              value={form.headName}
              onChange={(e) => setForm((p) => ({ ...p, headName: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
            />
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
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
              className="rounded border-slate-300"
            />
            <span>Department is active</span>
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
              {saving ? 'Saving...' : 'Save Department'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Department"
        message={`Are you sure you want to delete '${deleteTarget?.name}'?`}
        loading={deleting}
        error={deleteError}
      />
    </section>
  );
}
