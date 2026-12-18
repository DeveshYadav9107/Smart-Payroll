import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Trophy } from '@phosphor-icons/react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

export function StudentMarksPage() {
  const [viewMode, setViewMode] = useState('subject'); // 'subject' | 'all'
  const [examFilter, setExamFilter] = useState('');
  const [data, setData] = useState({
    marks: [],
    bySubject: [],
    byExam: [],
    overallSummary: {},
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .getMyMarks()
      .then((res) => {
        if (active) {
          setData(
            res.data || { marks: [], bySubject: [], byExam: [], overallSummary: {} }
          );
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to fetch marks.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const examNames = useMemo(
    () => Array.from(new Set((data.marks || []).map((m) => m.examName))),
    [data.marks]
  );

  const filteredMarks = useMemo(() => {
    if (!examFilter) return data.marks || [];
    return (data.marks || []).filter((m) => m.examName === examFilter);
  }, [data.marks, examFilter]);

  const summary = data.overallSummary || {};

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">My Marks</h1>
          <p className="text-xs text-[#64748B]">
            Subject-wise grades and teacher evaluation marks across assessments
          </p>
        </div>

        <div className="flex gap-1 rounded-xl border border-[#E6E8EC] bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('subject')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'subject'
                ? 'bg-[#0A2240] text-[#E8CA7A]'
                : 'text-[#334155] hover:bg-[#FBF6EA] hover:text-[#0A2240]'
            }`}
          >
            Subject-Wise Summary
          </button>
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'all'
                ? 'bg-[#0A2240] text-[#E8CA7A]'
                : 'text-[#334155] hover:bg-[#FBF6EA] hover:text-[#0A2240]'
            }`}
          >
            All Exam Marks
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Overall KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="prestige-card rounded-xl border-l-4 border-l-[#C89B3C] p-4">
          <p className="text-xs text-[#64748B]">Overall Percentage</p>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#8C6A22]">
            {loading ? '—' : `${summary.overallPercentage ?? 0}%`}
          </p>
        </div>
        <div className="prestige-card rounded-xl border-l-4 border-l-[#0A2240] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#64748B]">Overall Grade</p>
            <Trophy className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
          </div>
          <p className="font-heading mt-2 text-2xl font-bold text-[#0A2240]">
            {loading ? '—' : summary.overallGrade || '—'}
          </p>
        </div>
        <div className="prestige-card rounded-xl border-l-4 border-l-[#0A2240] p-4">
          <p className="text-xs text-[#64748B]">Marks Obtained / Max</p>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#0A2240]">
            {loading ? '—' : `${summary.totalObtained ?? 0} / ${summary.totalMax ?? 0}`}
          </p>
        </div>
        <div className="prestige-card rounded-xl border-l-4 border-l-[#C89B3C] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#64748B]">Subjects Evaluated</p>
            <BookOpen className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
          </div>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#0A2240]">
            {loading ? '—' : summary.totalSubjects ?? 0}
          </p>
        </div>
      </div>

      {/* View 1: Subject-Wise Summary */}
      {viewMode === 'subject' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <div className="prestige-card col-span-full rounded-xl p-6 text-center text-xs text-[#64748B]">
              Loading subject marks...
            </div>
          ) : (data.bySubject || []).length === 0 ? (
            <div className="prestige-card col-span-full rounded-xl p-6 text-center text-xs text-[#64748B]">
              No subject marks have been entered yet.
            </div>
          ) : (
            (data.bySubject || []).map((sub) => (
              <div
                key={sub.subject}
                className="prestige-card rounded-xl border-l-4 border-l-[#C89B3C] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-sm font-bold text-[#0A2240]">{sub.subject}</h2>
                  <StatusBadge
                    label={`Grade ${sub.latestGrade}`}
                    tone={sub.latestGrade === 'F' ? 'danger' : 'gold'}
                  />
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="font-tabular text-2xl font-bold text-[#0A2240]">
                    {sub.averagePercentage}%
                  </span>
                  <span className="font-tabular text-xs text-[#64748B]">
                    {sub.totalObtained} / {sub.totalMax} ({sub.assessmentsCount} test
                    {sub.assessmentsCount === 1 ? '' : 's'})
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* View 2: All Exam Marks */}
      {viewMode === 'all' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <select
              value={examFilter}
              onChange={(e) => setExamFilter(e.target.value)}
              className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240]"
            >
              <option value="">All Assessments</option>
              {examNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="prestige-card overflow-hidden rounded-xl">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
                <thead className="bg-[#FAF9F6] text-[#0A2240]">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Exam</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Subject</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Date</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Marks</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">%</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Grade</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Remarks &amp; Evaluator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                        Loading marks...
                      </td>
                    </tr>
                  ) : filteredMarks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                        No marks matching filter.
                      </td>
                    </tr>
                  ) : (
                    filteredMarks.map((m) => (
                      <tr key={m.id} className="hover:bg-[#FAF9F6]">
                        <td className="px-4 py-3 font-semibold text-[#0A2240]">{m.examName}</td>
                        <td className="px-4 py-3 font-medium text-[#334155]">{m.subject}</td>
                        <td className="font-tabular px-4 py-3 text-[#64748B]">
                          {new Date(m.examDate).toLocaleDateString(undefined, { timeZone: 'UTC' })}
                        </td>
                        <td className="font-tabular px-4 py-3 font-bold text-[#0A2240]">
                          {m.marksObtained} / {m.maxMarks}
                        </td>
                        <td className="font-tabular px-4 py-3 font-medium text-[#334155]">{m.percentage}%</td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            label={m.grade}
                            tone={m.grade === 'F' ? 'danger' : 'success'}
                          />
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          <p>{m.remarks || '—'}</p>
                          <p className="text-[10px] text-slate-400">By: {m.enteredByName}</p>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
