import { useCallback, useEffect, useState } from 'react';
import { PencilSimple, Plus, Trash, Trophy } from '@phosphor-icons/react';
import { adminApi } from '../../../api/adminApi.js';
import { extractApiError } from '../../../api/authApi.js';
import { ModalShell } from '../../../components/ModalShell.jsx';
import { StatusBadge } from '../../../components/StatusBadge.jsx';

export function YearlyResultsTab() {
  const [results, setResults] = useState([]);
  const [students, setStudents] = useState([]);
  const [studentFilter, setStudentFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    studentId: '',
    academicYear: '',
    className: '',
    section: '',
    totalMarksObtained: '',
    totalMaxMarks: '500',
    resultStatus: 'PASSED',
    remarks: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [resList, stuRes] = await Promise.all([
        adminApi.listAcademicResults(studentFilter ? { studentId: studentFilter } : {}),
        adminApi.listStudents({ page: 1, limit: 100, isActive: 'true' }),
      ]);
      setResults(resList.data?.results || []);
      const stuList = stuRes.data?.students || [];
      setStudents(stuList);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch multi-year academic results.'));
    } finally {
      setLoading(false);
    }
  }, [studentFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      studentId: studentFilter || students[0]?.id || '',
      academicYear: '2025-2026',
      className: '',
      section: '',
      totalMarksObtained: '',
      totalMaxMarks: '500',
      resultStatus: 'PASSED',
      remarks: '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      studentId: row.studentId,
      academicYear: row.academicYear,
      className: row.className,
      section: row.section || '',
      totalMarksObtained: String(row.totalMarksObtained),
      totalMaxMarks: String(row.totalMaxMarks),
      resultStatus: row.resultStatus || 'PASSED',
      remarks: row.remarks || '',
    });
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
        await adminApi.updateAcademicResult(editing.id, {
          academicYear: form.academicYear.trim(),
          className: form.className.trim(),
          section: form.section.trim() || null,
          totalMarksObtained: Number(form.totalMarksObtained),
          totalMaxMarks: Number(form.totalMaxMarks),
          resultStatus: form.resultStatus,
          remarks: form.remarks.trim() || null,
        });
        setNotice('Yearly academic result updated.');
      } else {
        await adminApi.createAcademicResult({
          studentId: form.studentId,
          academicYear: form.academicYear.trim(),
          className: form.className.trim(),
          section: form.section.trim() || null,
          totalMarksObtained: Number(form.totalMarksObtained),
          totalMaxMarks: Number(form.totalMaxMarks),
          resultStatus: form.resultStatus,
          remarks: form.remarks.trim() || null,
        });
        setNotice('Yearly academic result saved.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save academic result.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (
      !window.confirm(
        `Delete ${row.academicYear} (${row.className}) result for ${row.student?.firstName}?`
      )
    ) {
      return;
    }
    setError('');
    try {
      await adminApi.deleteAcademicResult(row.id);
      setNotice('Academic result deleted.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete academic result.'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={studentFilter}
          onChange={(e) => setStudentFilter(e.target.value)}
          className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Students</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.firstName} {s.lastName} ({s.rollNumber} • {s.className}-{s.section})
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus size={16} weight="bold" className="text-[#DFB963]" />
          <span>Add Yearly Result</span>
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

      <div className="prestige-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[#E6E8EC] bg-[#FBF6EA]/70 px-4 py-2.5 text-xs font-bold text-[#0A2240]">
          <Trophy size={16} weight="duotone" className="text-[#8C6A22]" />
          Multi-Year Class Result History (<span className="font-tabular">{results.length}</span>)
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FBF6EA] text-[#0A2240]">
              <tr>
                <th className="px-4 py-3 font-bold uppercase">Student</th>
                <th className="px-4 py-3 font-bold uppercase">Academic Year</th>
                <th className="px-4 py-3 font-bold uppercase">Class / Sec</th>
                <th className="px-4 py-3 font-bold uppercase">Marks</th>
                <th className="px-4 py-3 font-bold uppercase">% / Grade</th>
                <th className="px-4 py-3 font-bold uppercase">Status</th>
                <th className="px-4 py-3 text-right font-bold uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Loading yearly academic results...
                  </td>
                </tr>
              ) : results.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No yearly results added yet.
                  </td>
                </tr>
              ) : (
                results.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A2240]">
                        {r.student?.firstName} {r.student?.lastName}
                      </p>
                      <p className="font-tabular text-[11px] text-slate-500">
                        {r.student?.rollNumber}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-tabular font-bold text-[#0A2240]">
                      {r.academicYear}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {r.className}
                      {r.section ? ` (${r.section})` : ''}
                    </td>
                    <td className="px-4 py-3 font-tabular text-slate-700">
                      {r.totalMarksObtained} / {r.totalMaxMarks}
                    </td>
                    <td className="px-4 py-3 font-tabular font-bold text-[#0A2240]">
                      {Number(r.percentage).toFixed(1)}% ({r.grade})
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={r.resultStatus}
                        tone={r.resultStatus === 'DETAINED' ? 'danger' : 'success'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                          title="Edit"
                        >
                          <PencilSimple size={14} weight="regular" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
                          className="rounded-md border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                          title="Delete"
                        >
                          <Trash size={14} weight="regular" />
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
        title={editing ? 'Edit Yearly Academic Result' : 'Add Past / Yearly Class Result'}
        subtitle="Automatically computes percentage & grade and includes it in the student's cumulative Results view"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          {!editing && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Student *</label>
              <select
                required
                value={form.studentId}
                onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.rollNumber} • Current: {s.className}-
                    {s.section})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Academic Year *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 2024-2025"
                value={form.academicYear}
                onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Class *</label>
              <input
                type="text"
                required
                placeholder="e.g. Class 9"
                value={form.className}
                onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Section</label>
              <input
                type="text"
                placeholder="A"
                value={form.section}
                onChange={(e) => setForm((p) => ({ ...p, section: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Marks Obtained *
              </label>
              <input
                type="number"
                required
                min={0}
                step="any"
                value={form.totalMarksObtained}
                onChange={(e) => setForm((p) => ({ ...p, totalMarksObtained: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Max Marks *</label>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={form.totalMaxMarks}
                onChange={(e) => setForm((p) => ({ ...p, totalMaxMarks: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status *</label>
              <select
                value={form.resultStatus}
                onChange={(e) => setForm((p) => ({ ...p, resultStatus: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="PASSED">PASSED</option>
                <option value="PROMOTED">PROMOTED</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="DETAINED">DETAINED</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Remarks</label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))}
              placeholder="e.g. Distinction in Science & Mathematics"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:bg-[#FBF6EA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Update Result' : 'Save Result'}
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
