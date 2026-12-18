import { useCallback, useEffect, useState } from 'react';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { adminApi } from '../../../api/adminApi.js';
import { employeeApi } from '../../../api/employeeApi.js';
import { extractApiError } from '../../../api/authApi.js';
import { ModalShell } from '../../../components/ModalShell.jsx';
import { ConfirmModal } from '../../../components/ConfirmModal.jsx';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

const EMPTY_SLOT = {
  className: '10',
  section: 'A',
  dayOfWeek: 'MONDAY',
  daysOfWeek: ['MONDAY'],
  periodNumber: 1,
  startTime: '09:00',
  endTime: '09:45',
  subject: '',
  employeeId: '',
  teacherName: '',
  roomNumber: '',
};

export function TimetableTab() {
  const [className, setClassName] = useState('');
  const [section, setSection] = useState('');
  const [slots, setSlots] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SLOT);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadSlots = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listTimetable({
        ...(className.trim() ? { className: className.trim() } : {}),
        ...(section.trim() ? { section: section.trim() } : {}),
      });
      setSlots(res.data?.slots || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch timetable.'));
    } finally {
      setLoading(false);
    }
  }, [className, section]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  useEffect(() => {
    employeeApi
      .listEmployees({ page: 1, limit: 100, isActive: 'true' })
      .then((res) => setEmployees(res.data?.employees || []))
      .catch(() => {});
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_SLOT,
      className: className.trim() || '10',
      section: section.trim() || 'A',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (slot) => {
    setEditing(slot);
    setForm({
      className: slot.className,
      section: slot.section,
      dayOfWeek: slot.dayOfWeek,
      daysOfWeek: [slot.dayOfWeek],
      periodNumber: slot.periodNumber,
      startTime: slot.startTime,
      endTime: slot.endTime,
      subject: slot.subject,
      employeeId: slot.employeeId || '',
      teacherName: slot.teacherName || '',
      roomNumber: slot.roomNumber || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const toggleDayInForm = (day) => {
    setForm((prev) => {
      const exists = prev.daysOfWeek.includes(day);
      const next = exists
        ? prev.daysOfWeek.filter((d) => d !== day)
        : [...prev.daysOfWeek, day];
      return {
        ...prev,
        daysOfWeek: next,
        dayOfWeek: next[0] || prev.dayOfWeek,
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!editing && (!form.daysOfWeek || form.daysOfWeek.length === 0)) {
      setFormError('Select at least one weekday.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const { daysOfWeek: _ignored, ...rest } = form;
        const payload = {
          ...rest,
          periodNumber: Number(form.periodNumber),
          employeeId: form.employeeId || null,
        };
        await adminApi.updateTimetableSlot(editing.id, payload);
      } else {
        const payload = {
          ...form,
          dayOfWeek: form.daysOfWeek[0],
          daysOfWeek: form.daysOfWeek,
          periodNumber: Number(form.periodNumber),
          employeeId: form.employeeId || null,
        };
        await adminApi.createTimetableSlot(payload);
      }
      setModalOpen(false);
      await loadSlots();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save period slot.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await adminApi.deleteTimetableSlot(deleteTarget.id);
      setDeleteTarget(null);
      await loadSlots();
    } catch (err) {
      setDeleteError(extractApiError(err, 'Failed to delete slot.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Class (e.g. 10)"
            className="w-32 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={section}
            onChange={(e) => setSection(e.target.value)}
            placeholder="Section (e.g. A)"
            className="w-32 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          />
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus size={16} weight="bold" />
          <span>Add Period</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="prestige-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FBF6EA] text-[#0A2240]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Class</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Day</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Period</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Time</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Subject</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Teacher / Room</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Loading timetable...
                  </td>
                </tr>
              ) : slots.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No timetable periods configured yet.
                  </td>
                </tr>
              ) : (
                slots.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-medium text-[#0A2240]">
                      {s.className} - {s.section}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{s.dayOfWeek}</td>
                    <td className="px-4 py-3 font-tabular text-slate-700">P{s.periodNumber}</td>
                    <td className="px-4 py-3 font-tabular text-slate-700">
                      {s.startTime} - {s.endTime}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A2240]">{s.subject}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <span className="font-medium text-[#0A2240]">
                        {s.employee
                          ? `${s.employee.firstName} ${s.employee.lastName}`
                          : s.teacherName || '—'}
                      </span>
                      {s.employee?.staffId && (
                        <span className="font-tabular ml-1.5 rounded bg-[#FBF6EA] px-1.5 py-0.5 text-[10px] font-semibold text-[#8C6A22]">
                          {s.employee.staffId}
                        </span>
                      )}
                      {s.roomNumber ? ` • Room ${s.roomNumber}` : ''}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                        >
                          <PencilSimple size={14} weight="regular" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(s);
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

      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Timetable Slot' : 'Add Timetable Slot'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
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
            {editing ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Day *</label>
                <select
                  value={form.dayOfWeek}
                  onChange={(e) => setForm((p) => ({ ...p, dayOfWeek: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="sm:col-span-2">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700">Apply to Days *</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        daysOfWeek: p.daysOfWeek.length === DAYS.length ? ['MONDAY'] : [...DAYS],
                      }))
                    }
                    className="rounded-md border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-0.5 text-[11px] font-semibold text-[#8C6A22]"
                  >
                    {form.daysOfWeek.length === DAYS.length ? 'Reset to Mon' : 'All Mon–Sat'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => {
                    const active = form.daysOfWeek.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => toggleDayInForm(d)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-[#0A2240] bg-[#0A2240] text-[#E8CA7A]'
                            : 'border-slate-300 bg-white text-slate-600'
                        }`}
                      >
                        {d.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Period # *</label>
              <input
                type="number"
                required
                min={1}
                max={15}
                value={form.periodNumber}
                onChange={(e) => setForm((p) => ({ ...p, periodNumber: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Start Time *</label>
              <input
                type="text"
                required
                placeholder="09:00"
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
                placeholder="09:45"
                value={form.endTime}
                onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Subject *</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Assign Teacher (Links Faculty Timetable &amp; Period-1 Attendance)
              </label>
              <select
                value={form.employeeId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const emp = employees.find((item) => item.id === nextId);
                  setForm((p) => ({
                    ...p,
                    employeeId: nextId,
                    teacherName: emp ? `${emp.firstName} ${emp.lastName}`.trim() : p.teacherName,
                  }));
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Select Staff Account (Optional) --</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.staffId}) — {emp.employeeRole}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Teacher Display Name
              </label>
              <input
                type="text"
                value={form.teacherName}
                onChange={(e) => setForm((p) => ({ ...p, teacherName: e.target.value }))}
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
              {saving ? 'Saving...' : 'Save Period'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Timetable Slot"
        message={`Delete Period ${deleteTarget?.periodNumber} (${deleteTarget?.subject})?`}
        loading={deleting}
        error={deleteError}
      />
    </div>
  );
}
