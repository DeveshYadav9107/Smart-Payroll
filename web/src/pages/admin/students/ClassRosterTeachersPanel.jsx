import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ChalkboardTeacher,
  CheckCircle,
  GraduationCap,
  Plus,
  Trash,
} from '@phosphor-icons/react';
import { adminApi } from '../../../api/adminApi.js';
import { employeeApi } from '../../../api/employeeApi.js';
import { extractApiError } from '../../../api/authApi.js';
import { ModalShell } from '../../../components/ModalShell.jsx';
import { StatusBadge } from '../../../components/StatusBadge.jsx';

export function ClassRosterTeachersPanel() {
  const [availableClasses, setAvailableClasses] = useState([]);
  const [className, setClassName] = useState('');
  const [section, setSection] = useState('');
  const [academicYearFilter, setAcademicYearFilter] = useState('');

  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Quick Assign Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    employeeId: '',
    subject: '',
    academicYear: '2026-2027',
  });
  const [savingAssign, setSavingAssign] = useState(false);
  const [assignError, setAssignError] = useState('');

  const loadRoster = useCallback(
    async (overrideClass, overrideSection) => {
      setLoading(true);
      setError('');
      try {
        const cls = overrideClass !== undefined ? overrideClass : className;
        const sec = overrideSection !== undefined ? overrideSection : section;
        const [rosterRes, empRes] = await Promise.all([
          adminApi.getClassRosterAndTeachers({
            ...(cls.trim() ? { className: cls.trim() } : {}),
            ...(sec.trim() ? { section: sec.trim() } : {}),
            ...(academicYearFilter.trim() ? { academicYear: academicYearFilter.trim() } : {}),
          }),
          employeeApi.listEmployees({ page: 1, limit: 100, isActive: 'true' }),
        ]);

        const payload = rosterRes.data || {};
        const avail = payload.availableClasses || [];
        setAvailableClasses(avail);
        setStudents(payload.students || []);
        setAssignments(payload.assignments || []);

        const empList = empRes.data?.employees || [];
        setTeachers(empList);
        setAssignForm((prev) => ({
          ...prev,
          employeeId: prev.employeeId || empList[0]?.id || '',
        }));

        // Auto-select first available class-section on initial load
        if (!cls && !sec && avail.length > 0) {
          setClassName(avail[0].className);
          setSection(avail[0].section);
        }
      } catch (err) {
        setError(extractApiError(err, 'Failed to load class roster and assigned teachers.'));
      } finally {
        setLoading(false);
      }
    },
    [className, section, academicYearFilter]
  );

  // Debounce roster fetch cleanly when typing Class / Section filters manually
  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadRoster();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [loadRoster]);

  const handleSelectCombo = (comboKey) => {
    if (!comboKey) return;
    const found = availableClasses.find((c) => c.normalizedKey === comboKey);
    if (!found) return;
    setClassName(found.className);
    setSection(found.section);
  };

  const handleQuickAssign = async (e) => {
    e.preventDefault();
    if (!className.trim() || !section.trim()) {
      setAssignError('Select a Class and Section first.');
      return;
    }
    setSavingAssign(true);
    setAssignError('');
    try {
      const res = await adminApi.createTeacherSubject({
        employeeId: assignForm.employeeId,
        className: className.trim(),
        section: section.trim(),
        subject: assignForm.subject.trim(),
        academicYear: assignForm.academicYear.trim(),
      });
      setAssignModalOpen(false);
      setAssignForm((p) => ({ ...p, subject: '' }));
      setNotice(res.message || 'Teacher assigned to class.');
      await loadRoster();
    } catch (err) {
      setAssignError(extractApiError(err, 'Failed to assign teacher.'));
    } finally {
      setSavingAssign(false);
    }
  };

  const handleRemoveAssignment = async (item) => {
    const teacherName = `${item.employee?.firstName || ''} ${item.employee?.lastName || ''}`.trim();
    if (
      !window.confirm(
        `Remove ${teacherName} (${item.subject}) from Class ${item.className}-${item.section}?`
      )
    ) {
      return;
    }
    setError('');
    try {
      await adminApi.deleteTeacherSubject(item.id);
      setNotice('Teacher assignment removed.');
      await loadRoster();
    } catch (err) {
      setError(extractApiError(err, 'Unable to remove assignment.'));
    }
  };

  const selectedComboKey =
    availableClasses.find(
      (c) =>
        c.className.toLowerCase() === className.trim().toLowerCase() &&
        c.section.toLowerCase() === section.trim().toLowerCase()
    )?.normalizedKey || '';

  return (
    <div className="space-y-5">
      {/* Selector Bar */}
      <div className="prestige-card grid gap-3 rounded-xl p-4 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-4">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Quick Select Class &amp; Section
          </label>
          <select
            value={selectedComboKey}
            onChange={(e) => handleSelectCombo(e.target.value)}
            className="w-full rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240] focus:border-[#C89B3C] focus:outline-none"
          >
            <option value="">Choose class &amp; section...</option>
            {availableClasses.map((c) => (
              <option key={c.normalizedKey} value={c.normalizedKey}>
                {c.className} — Section {c.section}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Class
          </label>
          <input
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="e.g. Class 10"
            className="w-full rounded-lg border border-[#E6E8EC] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Section
          </label>
          <input
            type="text"
            value={section}
            onChange={(e) => setSection(e.target.value)}
            placeholder="e.g. A"
            className="w-full rounded-lg border border-[#E6E8EC] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Academic Year (Optional)
          </label>
          <input
            type="text"
            value={academicYearFilter}
            onChange={(e) => setAcademicYearFilter(e.target.value)}
            placeholder="All years"
            className="w-full rounded-lg border border-[#E6E8EC] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
          />
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs text-[#047857]">
          <span className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 shrink-0" weight="fill" />
            <span>{notice}</span>
          </span>
          <button type="button" onClick={() => setNotice('')} className="font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Side-by-Side Enrolled Students & Assigned Teachers */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: Enrolled Students */}
        <div className="prestige-card overflow-hidden rounded-xl">
          <div className="flex items-center justify-between border-b border-[#E6E8EC] bg-[#FAF9F6] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A2240]">
              <GraduationCap className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
              <span>
                Enrolled Students {className && section ? `(${className} — ${section})` : ''}
              </span>
            </div>
            <span className="font-tabular rounded-full border border-[#E6D5A9] bg-[#FBF6EA] px-2.5 py-0.5 text-[11px] font-bold text-[#8C6A22]">
              {students.length}
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-[#64748B]">Loading students...</div>
          ) : !className.trim() || !section.trim() ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              Select a Class and Section above to inspect enrolled students.
            </div>
          ) : students.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              No active students found in {className} — Section {section}.
            </div>
          ) : (
            <div className="max-h-[460px] divide-y divide-[#F1F3F6] overflow-y-auto custom-scrollbar">
              {students.map((stu) => (
                <div key={stu.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-[#FAF9F6]">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#0A2240]">
                      {stu.firstName} {stu.lastName}
                    </p>
                    <p className="font-tabular text-[11px] text-[#64748B]">
                      Roll #{stu.rollNumber} • {stu.studentCode}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusBadge label={`${stu.className}-${stu.section}`} tone="navy" />
                    <p className="font-tabular mt-0.5 text-[10px] text-[#64748B]">
                      {stu.academicYear}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Assigned Teachers */}
        <div className="prestige-card overflow-hidden rounded-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E8EC] bg-[#FAF9F6] px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A2240]">
              <ChalkboardTeacher className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
              <span>
                Assigned Teachers ({assignments.length})
              </span>
            </div>

            <button
              type="button"
              disabled={!className.trim() || !section.trim()}
              onClick={() => {
                setAssignError('');
                setAssignModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5 text-[#E8CA7A]" />
              <span>Assign Teacher</span>
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-[#64748B]">Loading assigned teachers...</div>
          ) : !className.trim() || !section.trim() ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              Select a Class and Section above to view and assign faculty members.
            </div>
          ) : assignments.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              No subject teachers assigned to {className} — Section {section} yet. Click
              &ldquo;Assign Teacher&rdquo; above to add one.
            </div>
          ) : (
            <div className="max-h-[460px] divide-y divide-[#F1F3F6] overflow-y-auto custom-scrollbar">
              {assignments.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-[#FAF9F6]">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#0A2240]">
                      {item.employee?.firstName} {item.employee?.lastName}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      <span className="font-tabular font-semibold text-[#8C6A22]">
                        {item.employee?.staffId}
                      </span>{' '}
                      • {item.employee?.designation || item.employee?.employeeRole}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right">
                      <StatusBadge label={item.subject} tone="gold" />
                      <p className="font-tabular mt-0.5 text-[10px] text-[#64748B]">
                        {item.academicYear}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAssignment(item)}
                      className="rounded-lg border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                      title="Remove Assignment"
                    >
                      <Trash className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Assign Modal */}
      <ModalShell
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title={`Assign Teacher to ${className} — Section ${section}`}
        subtitle="Students in this class will immediately see this teacher under My Class Teachers"
      >
        <form onSubmit={handleQuickAssign} className="space-y-4">
          {assignError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {assignError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Teacher *</label>
            <select
              required
              value={assignForm.employeeId}
              onChange={(e) => setAssignForm((p) => ({ ...p, employeeId: e.target.value }))}
              className="w-full rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-sm"
            >
              <option value="">Select active staff member...</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.firstName} {t.lastName} ({t.staffId} • {t.employeeRole})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Subject *</label>
              <input
                type="text"
                required
                value={assignForm.subject}
                onChange={(e) => setAssignForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="e.g. Physics"
                className="w-full rounded-lg border border-[#E6E8EC] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                Academic Year *
              </label>
              <input
                type="text"
                required
                value={assignForm.academicYear}
                onChange={(e) => setAssignForm((p) => ({ ...p, academicYear: e.target.value }))}
                className="w-full rounded-lg border border-[#E6E8EC] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAssign}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white hover:bg-[#13345E] disabled:opacity-50"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#E8CA7A]" />
              <span>{savingAssign ? 'Assigning...' : 'Assign Subject'}</span>
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
