import { useEffect, useMemo, useState } from 'react';
import { Award, BookOpen } from 'lucide-react';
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
          <h1 className="text-lg font-bold text-[#0B2545]">My Marks</h1>
          <p className="text-xs text-slate-500">
            Subject-wise grades and teacher evaluation marks across assessments
          </p>
        </div>

        <div className="flex gap-1 rounded-xl border border-[#E5E9F2] bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('subject')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              viewMode === 'subject'
                ? 'bg-[#0B2545] text-[#E3C68A]'
                : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
            }`}
          >
            Subject-Wise Summary
          </button>
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              viewMode === 'all'
                ? 'bg-[#0B2545] text-[#E3C68A]'
                : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
            }`}
          >
            All Exam Marks
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Overall KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Overall Percentage</p>
          <p className="mt-2 text-2xl font-bold text-[#85662D]">
            {loading ? '—' : `${summary.overallPercentage ?? 0}%`}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#0B2545] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">Overall Grade</p>
            <Award className="h-4 w-4 text-[#C5A059]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0B2545]">
            {loading ? '—' : summary.overallGrade || '—'}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#0B2545] bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Marks Obtained / Max</p>
          <p className="mt-2 text-2xl font-bold text-[#0B2545]">
            {loading ? '—' : `${summary.totalObtained ?? 0} / ${summary.totalMax ?? 0}`}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">Subjects Evaluated</p>
            <BookOpen className="h-4 w-4 text-[#C5A059]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0B2545]">
            {loading ? '—' : summary.totalSubjects ?? 0}
          </p>
        </div>
      </div>

      {/* View 1: Subject-Wise Summary */}
      {viewMode === 'subject' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <div className="col-span-full rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
              Loading subject marks...
            </div>
          ) : (data.bySubject || []).length === 0 ? (
            <div className="col-span-full rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
              No subject marks have been entered yet.
            </div>
          ) : (
            (data.bySubject || []).map((sub) => (
              <div
                key={sub.subject}
                className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#0B2545]">{sub.subject}</h2>
                  <StatusBadge
                    label={`Grade ${sub.latestGrade}`}
                    tone={sub.latestGrade === 'F' ? 'danger' : 'gold'}
                  />
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-[#0B2545]">
                    {sub.averagePercentage}%
                  </span>
                  <span className="text-xs text-slate-500">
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
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="">All Assessments</option>
              {examNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#FAF6EC] text-[#0B2545]">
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
                      <tr key={m.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-[#0B2545]">{m.examName}</td>
                        <td className="px-4 py-3 font-medium text-slate-800">{m.subject}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {new Date(m.examDate).toLocaleDateString(undefined, { timeZone: 'UTC' })}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#0B2545]">
                          {m.marksObtained} / {m.maxMarks}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-700">{m.percentage}%</td>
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
