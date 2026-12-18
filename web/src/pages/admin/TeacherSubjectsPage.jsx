import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle, MagnifyingGlass, Plus, ShieldCheck, Trash } from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { employeeApi } from '../../api/employeeApi.js';
import { extractApiError } from '../../api/authApi.js';
import { ModalShell } from '../../components/ModalShell.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ClassRosterTeachersPanel } from './students/ClassRosterTeachersPanel.jsx';

export function TeacherSubjectsPage({ embedded = false } = {}) {
  const [viewTab, setViewTab] = useState('allocations'); // 'allocations' | 'roster'
  const [assignments, setAssignments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [subjectSearch, setSubjectSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    className: '',
    section: '',
    subject: '',
    academicYear: '2026-2027',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [assignRes, empRes] = await Promise.all([
        adminApi.listTeacherSubjects({
          ...(employeeFilter ? { employeeId: employeeFilter } : {}),
          ...(classFilter.trim() ? { className: classFilter.trim() } : {}),
          ...(subjectSearch.trim() ? { subject: subjectSearch.trim() } : {}),
        }),
        employeeApi.listEmployees({ page: 1, limit: 100, isActive: 'true' }),
      ]);
      setAssignments(assignRes.data?.assignments || []);
      const empList = empRes.data?.employees || [];
      setTeachers(empList);
      setForm((prev) => ({
        ...prev,
        employeeId: prev.employeeId || empList[0]?.id || '',
      }));
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch teacher subject assignments.'));
    } finally {
      setLoading(false);
    }
  }, [employeeFilter, classFilter, subjectSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const res = await adminApi.createTeacherSubject({
        employeeId: form.employeeId,
        className: form.className.trim(),
        section: form.section.trim(),
        subject: form.subject.trim(),
        academicYear: form.academicYear.trim(),
      });
      setModalOpen(false);
      setForm((p) => ({ ...p, className: '', section: '', subject: '' }));
      setNotice(res.message || 'Subject assigned to teacher.');
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to assign subject.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const teacherName = `${item.employee?.firstName || ''} ${item.employee?.lastName || ''}`.trim();
    if (
      !window.confirm(
        `Remove assignment ${item.className}-${item.section} (${item.subject}) from ${teacherName}?`
      )
    ) {
      return;
    }
    setError('');
    try {
      await adminApi.deleteTeacherSubject(item.id);
      setNotice('Teacher subject assignment removed.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to remove assignment.'));
    }
  };

  return (
    <section className="space-y-6">
      <div className={`flex flex-wrap items-center gap-3 ${embedded ? 'justify-end' : 'justify-between'}`}>
        {!embedded && (
          <div>
            <h1 className="font-heading text-lg font-bold text-[#0A2240]">Teacher Subject Assignments</h1>
            <p className="text-xs text-[#64748B]">
              Control which classes, sections, and subjects each faculty member can grade or send
              announcements to
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl border border-[#E6E8EC] bg-white p-1 shadow-xs">
            {[
              { key: 'allocations', label: `All Allocations (${assignments.length})` },
              { key: 'roster', label: 'Class Roster & Assigned Teachers' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setViewTab(t.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewTab === t.key
                    ? 'bg-[#0A2240] text-[#E8CA7A]'
                    : 'text-[#64748B] hover:bg-[#FBF6EA] hover:text-[#0A2240]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setFormError('');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
          >
            <Plus className="h-4 w-4 text-[#E8CA7A]" />
            Assign Subject
          </button>
        </div>
      </div>

      {viewTab === 'roster' ? (
        <ClassRosterTeachersPanel />
      ) : (
        <>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] px-4 py-3 text-xs text-[#0A2240]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#8C6A22]" weight="duotone" />
        <p>
          Strict Subject Isolation is enforced in the backend: Teachers can ONLY create exam
          schedules, enter/update student marks, and post announcements for the exact{' '}
          <span className="font-semibold">(Class, Section, Subject)</span> rows configured here.
        </p>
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

      {/* Filter Bar */}
      <div className="prestige-card flex flex-wrap items-center gap-3 rounded-xl p-4">
        <div className="min-w-[220px]">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Teacher
          </label>
          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            className="w-full rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-sm text-[#0A2240]"
          >
            <option value="">All Teachers</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.firstName} {t.lastName} ({t.staffId})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[160px]">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Class
          </label>
          <input
            type="text"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            placeholder="e.g. Class 10"
            className="w-full rounded-lg border border-[#E6E8EC] px-3 py-2 text-sm"
          />
        </div>

        <div className="min-w-[200px] flex-1">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Subject Search
          </label>
          <div className="relative">
            <MagnifyingGlass className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={subjectSearch}
              onChange={(e) => setSubjectSearch(e.target.value)}
              placeholder="e.g. Physics, Mathematics..."
              className="w-full rounded-lg border border-[#E6E8EC] py-2 pr-3 pl-9 text-sm focus:border-[#C89B3C] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="prestige-card overflow-hidden rounded-xl">
        <div className="flex items-center gap-2 border-b border-[#E6E8EC] bg-[#FAF9F6] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A2240]">
          <BookOpen className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
          Active Subject Allocations ({assignments.length})
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            Loading teacher subject assignments...
          </div>
        ) : assignments.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            No teacher subject assignments found. Click &ldquo;Assign Subject&rdquo; to authorize
            a teacher for a class and subject.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E6E8EC] text-sm">
              <thead className="bg-[#FAF9F6] text-left text-xs font-semibold uppercase tracking-wider text-[#0A2240]">
                <tr>
                  <th className="px-4 py-3">Teacher</th>
                  <th className="px-4 py-3">Staff ID</th>
                  <th className="px-4 py-3">Class &amp; Section</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Academic Year</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F6]">
                {assignments.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0A2240]">
                        {item.employee?.firstName} {item.employee?.lastName}
                      </div>
                      <div className="text-xs text-[#64748B]">
                        {item.employee?.designation || item.employee?.employeeRole}
                      </div>
                    </td>
                    <td className="font-tabular px-4 py-3 text-xs font-bold text-[#8C6A22]">
                      {item.employee?.staffId}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={`${item.className} — Section ${item.section}`}
                        tone="navy"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={item.subject} tone="gold" />
                    </td>
                    <td className="font-tabular px-4 py-3 text-xs text-[#64748B]">{item.academicYear}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                      >
                        <Trash className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
        </>
      )}

      {/* Assign Subject Modal */}
      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Assign Subject to Teacher"
        subtitle="Authorizes the selected teacher to manage exams, marks, and announcements for this class/subject"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Teacher *</label>
            <select
              required
              value={form.employeeId}
              onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))}
              className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm"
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
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Class *</label>
              <input
                type="text"
                required
                value={form.className}
                onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))}
                placeholder="e.g. Class 10"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Section *</label>
              <input
                type="text"
                required
                value={form.section}
                onChange={(e) => setForm((p) => ({ ...p, section: e.target.value }))}
                placeholder="e.g. A"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Subject *</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="e.g. Physics"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Academic Year *
              </label>
              <input
                type="text"
                required
                value={form.academicYear}
                onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
                placeholder="2026-2027"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>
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
              {saving ? 'Assigning...' : 'Assign Subject'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
