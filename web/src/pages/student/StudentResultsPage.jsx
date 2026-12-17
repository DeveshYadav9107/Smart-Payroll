import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, GraduationCap, TrendingUp } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function statusTone(status) {
  if (status === 'PASSED' || status === 'PROMOTED') return 'success';
  if (status === 'IN_PROGRESS') return 'navy';
  if (status === 'DETAINED') return 'danger';
  return 'neutral';
}

export function StudentResultsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .getResults()
      .then((res) => {
        if (active) setData(res.data || null);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to fetch academic results.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const yearlyHistory = data?.yearlyHistory || [];
  const current = data?.currentYearComputed || null;
  const cumulativePct = Number(data?.cumulativePercentage || 0);
  const cumulativeGrade = data?.cumulativeGrade || '—';

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">Multi-Year Academic Results</h1>
          <p className="text-xs text-slate-500">
            Year-by-year class percentage history and cumulative academic performance
          </p>
        </div>
        <Link
          to="/student/marks"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#FAF6EC] px-3.5 py-2 text-xs font-semibold text-[#0B2545] hover:bg-[#F2E6CA]"
        >
          View Subject-Wise Marks →
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Cumulative Banner */}
      <div className="rounded-2xl border border-[#C5A059]/60 bg-gradient-to-r from-[#0B2545] to-[#123663] p-5 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C5A059]/20 text-[#E3C68A] ring-1 ring-[#C5A059]/40">
              <TrendingUp className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-medium text-[#E3C68A]">
                Cumulative Performance ({data?.totalYearsCount ?? 0} Academic Year(s))
              </p>
              <h2 className="mt-0.5 text-2xl font-bold">
                {loading ? '—' : `${cumulativePct.toFixed(1)}%`}{' '}
                <span className="text-sm font-semibold text-[#DEBF81]">
                  (Grade: {loading ? '—' : cumulativeGrade})
                </span>
              </h2>
            </div>
          </div>

          {data?.student && (
            <div className="rounded-xl bg-white/10 px-4 py-2 text-xs backdrop-blur-xs">
              <p className="font-semibold text-white">
                {data.student.firstName} {data.student.lastName}
              </p>
              <p className="text-[#E3C68A]">
                Current: {data.student.className} — Section {data.student.section}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Current Year Live Computed Summary */}
      {current && (
        <div className="rounded-2xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-[#85662D]" />
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">
                  Current Academic Year — {current.className} ({current.academicYear})
                </h3>
                <p className="text-xs text-slate-500">
                  Live average computed from {current.assessmentsCount} evaluated assessment(s)
                </p>
              </div>
            </div>
            <StatusBadge
              label={current.resultStatus === 'IN_PROGRESS' ? 'IN PROGRESS' : 'AWAITING MARKS'}
              tone={statusTone(current.resultStatus)}
            />
          </div>

          {current.assessmentsCount === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              No subject marks have been entered for the current term yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-[#FAF6EC] p-3">
                <p className="text-[11px] text-slate-500">Marks Obtained</p>
                <p className="mt-1 text-base font-bold text-[#0B2545]">
                  {current.totalMarksObtained} / {current.totalMaxMarks}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF6EC] p-3">
                <p className="text-[11px] text-slate-500">Percentage</p>
                <p className="mt-1 text-base font-bold text-[#0B2545]">
                  {Number(current.percentage).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF6EC] p-3">
                <p className="text-[11px] text-slate-500">Overall Grade</p>
                <p className="mt-1 text-base font-bold text-[#85662D]">{current.grade}</p>
              </div>
              <div className="rounded-xl bg-[#FAF6EC] p-3">
                <p className="text-[11px] text-slate-500">Assessments Graded</p>
                <p className="mt-1 text-base font-bold text-[#0B2545]">
                  {current.assessmentsCount}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Past / Completed Class History */}
      <div className="overflow-hidden rounded-2xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="flex items-center gap-2 border-b border-[#E5E9F2] bg-[#FAF6EC]/70 px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#0B2545]">
          <Award className="h-4 w-4 text-[#C5A059]" />
          Year-by-Year Academic Record ({yearlyHistory.length})
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading yearly result history...
          </div>
        ) : yearlyHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No completed previous class result history recorded yet. Completed academic year
            reports added by Administration will appear here chronologically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E5E9F2] text-left text-xs">
              <thead className="bg-[#FAF6EC] text-[#0B2545]">
                <tr>
                  <th className="px-4 py-3 font-bold uppercase">Academic Year</th>
                  <th className="px-4 py-3 font-bold uppercase">Class / Sec</th>
                  <th className="px-4 py-3 font-bold uppercase">Total Marks</th>
                  <th className="px-4 py-3 font-bold uppercase">Percentage</th>
                  <th className="px-4 py-3 font-bold uppercase">Grade</th>
                  <th className="px-4 py-3 font-bold uppercase">Status</th>
                  <th className="px-4 py-3 font-bold uppercase">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {yearlyHistory.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF6EC]/30">
                    <td className="px-4 py-3 font-mono font-bold text-[#0B2545]">
                      {row.academicYear}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0B2545]">
                      {row.className}
                      {row.section ? ` (${row.section})` : ''}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {row.totalMarksObtained} / {row.totalMaxMarks}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#0B2545]">
                      {Number(row.percentage).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={row.grade} tone="gold" />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={row.resultStatus}
                        tone={statusTone(row.resultStatus)}
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-500">{row.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
