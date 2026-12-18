import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle,
  ClipboardText,
  MagnifyingGlass,
  Plus,
  ShieldCheck,
  Trophy,
  Users,
  Warning,
} from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { ModalShell } from '../../components/ModalShell.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function previewGrade(marks, maxMarks) {
  if (marks === '' || marks === null || marks === undefined) return null;
  const num = Number(marks);
  const max = Number(maxMarks);
  if (Number.isNaN(num) || Number.isNaN(max) || max <= 0 || num < 0 || num > max) return null;
  const pct = (num / max) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 35) return 'D';
  return 'F';
}

function gradeTone(grade) {
  if (!grade) return 'neutral';
  if (grade === 'A+' || grade === 'A') return 'success';
  if (grade === 'B+' || grade === 'B' || grade === 'C') return 'navy';
  if (grade === 'D') return 'warning';
  return 'danger';
}

export function StaffMarksPage() {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classSectionKey, setClassSectionKey] = useState('');
  const [examFilter, setExamFilter] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Add Subject / Exam modal (strictly locked to teacher's assigned combinations)
  const [createOpen, setCreateOpen] = useState(false);
  const [savingSubject, setSavingSubject] = useState(false);
  const [createError, setCreateError] = useState('');
  const [subjectForm, setSubjectForm] = useState({
    examName: '',
    classSectionKey: '',
    subject: '',
    examDate: new Date().toISOString().slice(0, 10),
    maxMarks: '100',
    startTime: '09:00',
    endTime: '12:00',
    roomNumber: '',
  });

  // Bulk Marks Entry modal
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [entriesError, setEntriesError] = useState('');
  const [savingMarks, setSavingMarks] = useState(false);
  const [rosterRows, setRosterRows] = useState([]);

  const selectedFilterParts = useMemo(() => {
    if (!classSectionKey) return { className: '', section: '' };
    const [className, section] = classSectionKey.split('::');
    return { className: className || '', section: section || '' };
  }, [classSectionKey]);

  const modalAllowedSubjects = useMemo(() => {
    if (!subjectForm.classSectionKey) return [];
    const matchedClass = classes.find(
      (c) => `${c.className}::${c.section}` === subjectForm.classSectionKey
    );
    return matchedClass?.subjects || [];
  }, [classes, subjectForm.classSectionKey]);

  const loadAssignmentsAndClasses = useCallback(async () => {
    try {
      const [assignRes, classRes] = await Promise.all([
        staffApi.listMyMarkAssignments(),
        staffApi.listMarkClasses(),
      ]);
      setAssignments(assignRes.data?.assignments || []);
      setClasses(classRes.data?.classes || []);
    } catch {
      setAssignments([]);
      setClasses([]);
    }
  }, []);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.listMarkSubjects({
        ...(selectedFilterParts.className ? { className: selectedFilterParts.className } : {}),
        ...(selectedFilterParts.section ? { section: selectedFilterParts.section } : {}),
        ...(examFilter.trim() ? { examName: examFilter.trim() } : {}),
      });
      setSubjects(res.data?.subjects || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch subject exam schedules.'));
    } finally {
      setLoading(false);
    }
  }, [selectedFilterParts, examFilter]);

  useEffect(() => {
    loadAssignmentsAndClasses();
  }, [loadAssignmentsAndClasses]);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  const openCreateModal = () => {
    const defaultClass =
      (classSectionKey &&
        classes.find((c) => `${c.className}::${c.section}` === classSectionKey)) ||
      classes[0] ||
      null;
    const defaultKey = defaultClass ? `${defaultClass.className}::${defaultClass.section}` : '';
    const defaultSubject = defaultClass?.subjects?.[0] || '';

    setSubjectForm({
      examName: examFilter.trim() || '',
      classSectionKey: defaultKey,
      subject: defaultSubject,
      examDate: new Date().toISOString().slice(0, 10),
      maxMarks: '100',
      startTime: '09:00',
      endTime: '12:00',
      roomNumber: '',
    });
    setCreateError('');
    setCreateOpen(true);
  };

  const handleModalClassChange = (nextKey) => {
    const matchedClass = classes.find((c) => `${c.className}::${c.section}` === nextKey);
    setSubjectForm((prev) => ({
      ...prev,
      classSectionKey: nextKey,
      subject: matchedClass?.subjects?.[0] || '',
    }));
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    const [className, section] = (subjectForm.classSectionKey || '').split('::');
    if (!className || !section || !subjectForm.subject) {
      setCreateError('Please select an assigned Class, Section, and Subject.');
      return;
    }

    setSavingSubject(true);
    setCreateError('');
    try {
      const res = await staffApi.createMarkSubject({
        examName: subjectForm.examName.trim(),
        className,
        section,
        subject: subjectForm.subject,
        examDate: subjectForm.examDate,
        maxMarks: Number(subjectForm.maxMarks),
        ...(subjectForm.startTime.trim() ? { startTime: subjectForm.startTime.trim() } : {}),
        ...(subjectForm.endTime.trim() ? { endTime: subjectForm.endTime.trim() } : {}),
        ...(subjectForm.roomNumber.trim() ? { roomNumber: subjectForm.roomNumber.trim() } : {}),
      });
      setCreateOpen(false);
      setNotice(res.message || 'Subject exam added successfully.');
      await loadSubjects();
    } catch (err) {
      setCreateError(extractApiError(err, 'Failed to add subject exam.'));
    } finally {
      setSavingSubject(false);
    }
  };

  const openMarksModal = async (schedule) => {
    setSelectedSchedule(schedule);
    setEntriesLoading(true);
    setEntriesError('');
    setRosterRows([]);
    try {
      const res = await staffApi.getMarkEntries(schedule.id);
      const students = res.data?.students || [];
      setSelectedSchedule(res.data?.schedule || schedule);
      setRosterRows(
        students.map((stu) => ({
          ...stu,
          marksInput:
            stu.marksObtained !== null && stu.marksObtained !== undefined
              ? String(stu.marksObtained)
              : '',
          remarksInput: stu.remarks || '',
        }))
      );
    } catch (err) {
      setEntriesError(extractApiError(err, 'Failed to load students for mark entry.'));
    } finally {
      setEntriesLoading(false);
    }
  };

  const updateRowField = (studentId, field, value) => {
    setRosterRows((prev) =>
      prev.map((row) => (row.id === studentId ? { ...row, [field]: value } : row))
    );
  };

  const handleSaveMarks = async (e) => {
    e.preventDefault();
    if (!selectedSchedule) return;
    setEntriesError('');

    const filled = rosterRows.filter((row) => String(row.marksInput).trim() !== '');
    if (filled.length === 0) {
      setEntriesError('Enter marks for at least one student before saving.');
      return;
    }

    const maxMarks = Number(selectedSchedule.maxMarks);
    for (const row of filled) {
      const score = Number(row.marksInput);
      if (Number.isNaN(score) || score < 0 || score > maxMarks) {
        setEntriesError(
          `Invalid marks for ${row.firstName} ${row.lastName} (${row.rollNumber}). Must be between 0 and ${maxMarks}.`
        );
        return;
      }
    }

    setSavingMarks(true);
    try {
      const res = await staffApi.bulkSaveMarks({
        examScheduleId: selectedSchedule.id,
        entries: filled.map((row) => ({
          studentId: row.id,
          marksObtained: Number(row.marksInput),
          remarks: row.remarksInput.trim() || undefined,
        })),
      });
      setSelectedSchedule(null);
      setNotice(res.message || `Saved marks for ${filled.length} student(s).`);
      await loadSubjects();
    } catch (err) {
      setEntriesError(extractApiError(err, 'Failed to save student marks.'));
    } finally {
      setSavingMarks(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">Student Subject Marks</h1>
          <p className="text-xs text-slate-500">
            Strictly scoped to your assigned classes and subjects — create exams and update marks
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          disabled={assignments.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4 text-[#E8CA7A]" />
          Add Subject / Exam
        </button>
      </div>

      {/* Assigned Subjects Banner */}
      {assignments.length === 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#B45309]">
          <Warning className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" weight="fill" />
          <div>
            <p className="font-bold">No Assigned Subjects Found</p>
            <p className="mt-0.5 text-amber-800">
              You have not been assigned any classes or subjects yet. Please contact School
              Administration to assign your classes and subjects under Teacher Subjects before
              creating exams or entering marks.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E3C68A]/70 bg-[#FAF6EC] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2545]">
              <ShieldCheck className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
              Your Assigned Subjects:
            </span>
            {assignments.map((a) => (
              <span
                key={a.id}
                className="rounded-full border border-[#C5A059]/40 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0B2545]"
              >
                {a.className}-{a.section} • {a.subject} ({a.academicYear})
              </span>
            ))}
          </div>
        </div>
      )}

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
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
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5E9F2] bg-white p-4 shadow-xs">
        <div className="min-w-[220px]">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Assigned Class &amp; Section
          </label>
          <select
            value={classSectionKey}
            onChange={(e) => setClassSectionKey(e.target.value)}
            className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm text-[#0B2545] focus:border-[#C5A059] focus:outline-none"
          >
            <option value="">All Assigned Classes</option>
            {classes.map((c) => {
              const key = `${c.className}::${c.section}`;
              return (
                <option key={key} value={key}>
                  {c.className} — Section {c.section}
                </option>
              );
            })}
          </select>
        </div>

        <div className="min-w-[240px] flex-1">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Filter by Exam Name
          </label>
          <div className="relative">
            <MagnifyingGlass className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={examFilter}
              onChange={(e) => setExamFilter(e.target.value)}
              placeholder="e.g. Unit Test 1, Mid Term..."
              className="w-full rounded-lg border border-[#E5E9F2] py-2 pr-3 pl-9 text-sm text-[#0B2545] focus:border-[#C5A059] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Subject Exams Table */}
      <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E5E9F2] bg-[#FAF6EC]/70 px-4 py-3">
          <div className="font-heading flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0A2240]">
            <BookOpen className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
            Your Assigned Subject Assessments ({subjects.length})
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading subject assessments...
          </div>
        ) : subjects.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {assignments.length === 0
              ? 'Assign subjects from Admin first to see assessments here.'
              : 'No assessments found for your assigned subjects yet. Click "Add Subject / Exam" to create one.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E5E9F2] text-sm">
              <thead className="bg-[#FAF6EC] text-left text-xs font-semibold uppercase tracking-wider text-[#0B2545]">
                <tr>
                  <th className="px-4 py-3">Exam Name</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Class / Sec</th>
                  <th className="px-4 py-3">Exam Date</th>
                  <th className="px-4 py-3">Max Marks</th>
                  <th className="px-4 py-3">Marks Entered</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9F2]">
                {subjects.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF6EC]/40">
                    <td className="px-4 py-3 font-medium text-[#0B2545]">{item.examName}</td>
                    <td className="px-4 py-3 text-[#334155]">{item.subject}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={`${item.className} — ${item.section}`}
                        tone="navy"
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDate(item.examDate)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0B2545]">{item.maxMarks}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={`${item._count?.results ?? 0} Student(s)`}
                        tone={(item._count?.results ?? 0) > 0 ? 'success' : 'gold'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openMarksModal(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#FAF6EC] px-3 py-1.5 text-xs font-semibold text-[#0B2545] transition hover:bg-[#F2E6CA]"
                      >
                        <ClipboardText className="h-3.5 w-3.5 text-[#8C6A22]" />
                        Enter / Edit Marks
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Subject / Exam Modal (Locked to Assigned Class & Subject) */}
      <ModalShell
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Assigned Subject Assessment"
        subtitle="Only your Admin-assigned class and subject combinations are permitted"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateSubject} className="space-y-4">
          {createError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {createError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Exam Name *
              </label>
              <input
                type="text"
                required
                value={subjectForm.examName}
                onChange={(e) => setSubjectForm((p) => ({ ...p, examName: e.target.value }))}
                placeholder="e.g. Half Yearly Examination 2026"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Assigned Class &amp; Section *
              </label>
              <select
                required
                value={subjectForm.classSectionKey}
                onChange={(e) => handleModalClassChange(e.target.value)}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                {classes.map((c) => {
                  const key = `${c.className}::${c.section}`;
                  return (
                    <option key={key} value={key}>
                      {c.className} — Section {c.section}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Assigned Subject *
              </label>
              <select
                required
                value={subjectForm.subject}
                onChange={(e) => setSubjectForm((p) => ({ ...p, subject: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                {modalAllowedSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Max Marks *
              </label>
              <input
                type="number"
                required
                min="1"
                max="1000"
                step="0.5"
                value={subjectForm.maxMarks}
                onChange={(e) => setSubjectForm((p) => ({ ...p, maxMarks: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Exam Date *
              </label>
              <input
                type="date"
                required
                value={subjectForm.examDate}
                onChange={(e) => setSubjectForm((p) => ({ ...p, examDate: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Room Number
              </label>
              <input
                type="text"
                value={subjectForm.roomNumber}
                onChange={(e) => setSubjectForm((p) => ({ ...p, roomNumber: e.target.value }))}
                placeholder="Optional (e.g. R-204)"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Time Window
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={subjectForm.startTime}
                  onChange={(e) => setSubjectForm((p) => ({ ...p, startTime: e.target.value }))}
                  placeholder="09:00"
                  className="w-full rounded-lg border border-[#E5E9F2] px-2.5 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                />
                <span className="text-xs text-slate-400">–</span>
                <input
                  type="text"
                  value={subjectForm.endTime}
                  onChange={(e) => setSubjectForm((p) => ({ ...p, endTime: e.target.value }))}
                  placeholder="12:00"
                  className="w-full rounded-lg border border-[#E5E9F2] px-2.5 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E5E9F2] pt-3">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingSubject}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {savingSubject ? 'Saving...' : 'Create Subject Exam'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Bulk Marks Entry Modal */}
      <ModalShell
        isOpen={Boolean(selectedSchedule)}
        onClose={() => setSelectedSchedule(null)}
        title={
          selectedSchedule
            ? `${selectedSchedule.subject} — ${selectedSchedule.examName}`
            : 'Enter Marks'
        }
        subtitle={
          selectedSchedule
            ? `${selectedSchedule.className} (Section ${selectedSchedule.section}) • Max Marks: ${selectedSchedule.maxMarks} • Exam Date: ${formatDate(selectedSchedule.examDate)}`
            : ''
        }
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSaveMarks} className="space-y-4">
          {entriesError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {entriesError}
            </div>
          )}

          {entriesLoading ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Loading class roster and existing marks...
            </div>
          ) : rosterRows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E6E8EC] py-8 text-center text-sm text-[#64748B]">
              <Users className="mx-auto mb-2 h-6 w-6 text-slate-400" />
              No active students found in {selectedSchedule?.className} Section{' '}
              {selectedSchedule?.section}.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#E5E9F2]">
              <table className="min-w-full divide-y divide-[#E5E9F2] text-sm">
                <thead className="bg-[#FAF6EC] text-left text-xs font-semibold uppercase tracking-wider text-[#0B2545]">
                  <tr>
                    <th className="px-3 py-2.5">Roll No.</th>
                    <th className="px-3 py-2.5">Student ID</th>
                    <th className="px-3 py-2.5">Student Name</th>
                    <th className="w-36 px-3 py-2.5">
                      Marks (0–{selectedSchedule?.maxMarks})
                    </th>
                    <th className="px-3 py-2.5">Grade</th>
                    <th className="px-3 py-2.5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E9F2]">
                  {rosterRows.map((row) => {
                    const computedGrade = previewGrade(
                      row.marksInput,
                      selectedSchedule?.maxMarks
                    );
                    const pct =
                      row.marksInput !== '' &&
                      !Number.isNaN(Number(row.marksInput)) &&
                      Number(selectedSchedule?.maxMarks) > 0
                        ? `${Math.round(
                            (Number(row.marksInput) / Number(selectedSchedule.maxMarks)) * 100
                          )}%`
                        : null;

                    return (
                      <tr key={row.id} className="hover:bg-[#FAF6EC]/30">
                        <td className="px-3 py-2 font-mono text-xs text-slate-600">
                          {row.rollNumber}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs font-semibold text-[#0B2545]">
                          {row.studentCode}
                        </td>
                        <td className="px-3 py-2 font-medium text-[#0B2545]">
                          {row.firstName} {row.lastName}
                          {row.enteredByName && (
                            <div className="text-[11px] font-normal text-slate-400">
                              Last updated by {row.enteredByName}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0"
                            max={selectedSchedule?.maxMarks}
                            step="0.5"
                            value={row.marksInput}
                            onChange={(e) =>
                              updateRowField(row.id, 'marksInput', e.target.value)
                            }
                            placeholder="Marks"
                            className="w-28 rounded-lg border border-[#E5E9F2] px-2.5 py-1.5 text-sm text-[#0B2545] focus:border-[#C5A059] focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2">
                          {computedGrade ? (
                            <StatusBadge
                              label={`${computedGrade} (${pct})`}
                              tone={gradeTone(computedGrade)}
                            />
                          ) : row.marksInput !== '' ? (
                            <StatusBadge label="Invalid" tone="danger" />
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={row.remarksInput}
                            onChange={(e) =>
                              updateRowField(row.id, 'remarksInput', e.target.value)
                            }
                            placeholder="Optional remark"
                            className="w-full min-w-[140px] rounded-lg border border-[#E5E9F2] px-2.5 py-1.5 text-xs focus:border-[#C5A059] focus:outline-none"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E9F2] pt-3">
            <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
              <Trophy className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
              Grades (A+ to F) are automatically calculated and visible on each student&apos;s My
              Marks portal.
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedSchedule(null)}
                className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMarks || rosterRows.length === 0}
                className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
              >
                {savingMarks ? 'Saving Marks...' : 'Save All Marks'}
              </button>
            </div>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
