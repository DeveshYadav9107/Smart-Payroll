import { useCallback, useEffect, useState } from 'react';
import { PencilSimple, Plus, Trash, Trophy } from '@phosphor-icons/react';
import { adminApi } from '../../../api/adminApi.js';
import { extractApiError } from '../../../api/authApi.js';
import { ModalShell } from '../../../components/ModalShell.jsx';
import { ConfirmModal } from '../../../components/ConfirmModal.jsx';

const EMPTY_EXAM = {
  examName: '',
  className: '10',
  section: 'A',
  subject: '',
  examDate: '',
  startTime: '10:00',
  endTime: '13:00',
  maxMarks: 100,
  roomNumber: '',
};

function previewGrade(marks, max) {
  const m = Number(marks);
  const total = Number(max) || 100;
  if (Number.isNaN(m)) return '—';
  const pct = (m / total) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 35) return 'D';
  return 'F';
}

export function ExamsResultsTab() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Schedule Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_EXAM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Enter Marks Modal
  const [marksExam, setMarksExam] = useState(null);
  const [marksRoster, setMarksRoster] = useState([]);
  const [marksInputs, setMarksInputs] = useState({});
  const [marksLoading, setMarksLoading] = useState(false);
  const [marksSaving, setMarksSaving] = useState(false);
  const [marksError, setMarksError] = useState('');

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listExamSchedules();
      setSchedules(res.data?.schedules || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch exam schedules.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchedules();
  }, [loadSchedules]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_EXAM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      examName: item.examName,
      className: item.className,
      section: item.section,
      subject: item.subject,
      examDate: new Date(item.examDate).toISOString().slice(0, 10),
      startTime: item.startTime,
      endTime: item.endTime,
      maxMarks: item.maxMarks,
      roomNumber: item.roomNumber || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    setNotice('');
    try {
      const payload = { ...form, maxMarks: Number(form.maxMarks) };
      if (editing) {
        await adminApi.updateExamSchedule(editing.id, payload);
        setNotice('Exam schedule updated.');
      } else {
        await adminApi.createExamSchedule(payload);
        setNotice('Exam schedule created.');
      }
      setModalOpen(false);
      await loadSchedules();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save exam schedule.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await adminApi.deleteExamSchedule(deleteTarget.id);
      setDeleteTarget(null);
      setNotice('Exam schedule deleted.');
      await loadSchedules();
    } catch (err) {
      setDeleteError(extractApiError(err, 'Unable to delete exam schedule.'));
    } finally {
      setDeleting(false);
    }
  };

  const openEnterMarks = async (exam) => {
    setMarksExam(exam);
    setMarksLoading(true);
    setMarksError('');
    try {
      const [stuRes, resRes] = await Promise.all([
        adminApi.listStudents({
          page: 1,
          limit: 100,
          isActive: 'true',
          className: exam.className,
          section: exam.section,
        }),
        adminApi.listExamResults({ examScheduleId: exam.id }),
      ]);
      const students = stuRes.data?.students || [];
      const existingMap = new Map(
        (resRes.data?.results || []).map((r) => [r.studentId, r])
      );
      const initial = {};
      for (const s of students) {
        const prev = existingMap.get(s.id);
        initial[s.id] = {
          marksObtained: prev ? String(prev.marksObtained) : '',
          remarks: prev?.remarks || '',
        };
      }
      setMarksRoster(students);
      setMarksInputs(initial);
    } catch (err) {
      setMarksError(extractApiError(err, 'Failed to load students for marks entry.'));
    } finally {
      setMarksLoading(false);
    }
  };

  const handleSaveMarks = async (e) => {
    e.preventDefault();
    if (!marksExam) return;
    const rowsToSave = marksRoster
      .filter((s) => String(marksInputs[s.id]?.marksObtained ?? '').trim() !== '')
      .map((s) => ({
        studentId: s.id,
        marksObtained: Number(marksInputs[s.id].marksObtained),
        remarks: marksInputs[s.id]?.remarks || '',
      }));

    if (rowsToSave.length === 0) {
      setMarksError('Enter marks for at least one student before saving.');
      return;
    }

    setMarksSaving(true);
    setMarksError('');
    setNotice('');
    try {
      const res = await adminApi.bulkUpsertExamResults({
        examScheduleId: marksExam.id,
        results: rowsToSave,
      });
      setMarksExam(null);
      setNotice(res.message || 'Exam results saved.');
    } catch (err) {
      setMarksError(extractApiError(err, 'Failed to save exam results.'));
    } finally {
      setMarksSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus size={16} weight="bold" />
          <span>Add Exam Schedule</span>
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

      <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-[#FAF6EC] text-[#0B2545]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Exam Name</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Class</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Subject</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Date &amp; Time</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Max Marks</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Room</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Loading exam schedules...
                  </td>
                </tr>
              ) : schedules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No exam schedules created yet.
                  </td>
                </tr>
              ) : (
                schedules.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">{ex.examName}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {ex.className} - {ex.section}
                    </td>
                    <td className="px-4 py-3 text-slate-800">{ex.subject}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {new Date(ex.examDate).toLocaleDateString(undefined, { timeZone: 'UTC' })} •{' '}
                      {ex.startTime}-{ex.endTime}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{ex.maxMarks}</td>
                    <td className="px-4 py-3 text-slate-600">{ex.roomNumber || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEnterMarks(ex)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E6D5A9] bg-[#FBF6EA] px-2.5 py-1 text-[11px] font-medium text-[#0A2240] transition-colors hover:bg-[#F3E6C8]"
                        >
                          <Trophy size={12} weight="duotone" className="text-[#8C6A22]" /> Enter Marks
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(ex)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                        >
                          <PencilSimple size={14} weight="regular" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(ex);
                          }}
                          className="rounded-md border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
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

      {/* Add / Edit Schedule Modal */}
      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Exam Schedule' : 'Add Exam Schedule'}
      >
        <form onSubmit={handleSaveSchedule} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Exam Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Mid-Term Examination"
                value={form.examName}
                onChange={(e) => setForm((p) => ({ ...p, examName: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Class *</label>
              <input
                type="text"
                required
                value={form.className}
                onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Section *</label>
              <input
                type="text"
                required
                value={form.section}
                onChange={(e) => setForm((p) => ({ ...p, section: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Subject *</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Exam Date *</label>
              <input
                type="date"
                required
                value={form.examDate}
                onChange={(e) => setForm((p) => ({ ...p, examDate: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Start Time *</label>
              <input
                type="text"
                required
                value={form.startTime}
                onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">End Time *</label>
              <input
                type="text"
                required
                value={form.endTime}
                onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Max Marks *</label>
              <input
                type="number"
                required
                min={1}
                value={form.maxMarks}
                onChange={(e) => setForm((p) => ({ ...p, maxMarks: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Room Number</label>
              <input
                type="text"
                value={form.roomNumber}
                onChange={(e) => setForm((p) => ({ ...p, roomNumber: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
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
              {saving ? 'Saving...' : 'Save Schedule'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Enter Marks Modal */}
      <ModalShell
        isOpen={Boolean(marksExam)}
        onClose={() => setMarksExam(null)}
        title={marksExam ? `Enter Marks — ${marksExam.examName} (${marksExam.subject})` : 'Enter Marks'}
        subtitle={
          marksExam
            ? `Class ${marksExam.className}-${marksExam.section} • Max Marks: ${marksExam.maxMarks}`
            : undefined
        }
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveMarks} className="space-y-4">
          {marksError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {marksError}
            </div>
          )}

          {marksLoading ? (
            <div className="py-6 text-center text-xs text-slate-500">Loading students...</div>
          ) : marksRoster.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              No active students found in Class {marksExam?.className}-{marksExam?.section}.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto rounded-lg border border-[#E5E9F2]">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#FAF6EC] text-[#0B2545]">
                  <tr>
                    <th className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider">Roll #</th>
                    <th className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider">Student</th>
                    <th className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider">Marks</th>
                    <th className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider">Grade</th>
                    <th className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {marksRoster.map((s) => {
                    const row = marksInputs[s.id] || { marksObtained: '', remarks: '' };
                    return (
                      <tr key={s.id}>
                        <td className="px-3 py-2 font-mono">{s.rollNumber}</td>
                        <td className="px-3 py-2 font-medium">
                          {s.firstName} {s.lastName}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={0}
                            max={marksExam?.maxMarks}
                            step="0.5"
                            value={row.marksObtained}
                            onChange={(e) =>
                              setMarksInputs((p) => ({
                                ...p,
                                [s.id]: { ...row, marksObtained: e.target.value },
                              }))
                            }
                            className="w-24 rounded border border-slate-300 px-2 py-1 text-xs"
                          />
                        </td>
                        <td className="px-3 py-2 font-semibold text-[#0B2545]">
                          {row.marksObtained !== ''
                            ? previewGrade(row.marksObtained, marksExam?.maxMarks)
                            : '—'}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={row.remarks}
                            onChange={(e) =>
                              setMarksInputs((p) => ({
                                ...p,
                                [s.id]: { ...row, remarks: e.target.value },
                              }))
                            }
                            className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setMarksExam(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={marksSaving || marksRoster.length === 0}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {marksSaving ? 'Saving...' : 'Save Results'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Exam Schedule"
        message={`Delete ${deleteTarget?.examName} (${deleteTarget?.subject})?`}
        loading={deleting}
        error={deleteError}
      />
    </div>
  );
}
