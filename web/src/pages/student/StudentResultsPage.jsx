import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, TrendUp, Trophy } from '@phosphor-icons/react';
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
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Multi-Year Academic Results</h1>
          <p className="text-xs text-[#64748B]">
            Year-by-year class percentage history and cumulative academic performance
          </p>
        </div>
        <Link
          to="/student/marks"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-3.5 py-2 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
        >
          <span>View Subject-Wise Marks</span>
          <ArrowRight className="h-3.5 w-3.5" weight="bold" />
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Cumulative Banner */}
      <div className="rounded-xl border border-[#0A2240] bg-[#0A2240] p-5 text-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C89B3C]/20 text-[#E8CA7A] ring-1 ring-[#C89B3C]/40">
              <TrendUp className="h-6 w-6" weight="duotone" />
            </span>
            <div>
              <p className="text-xs font-medium text-[#E8CA7A]">
                Cumulative Performance ({data?.totalYearsCount ?? 0} Academic Year(s))
              </p>
              <h2 className="font-tabular font-heading mt-0.5 text-2xl font-bold text-white">
                {loading ? '—' : `${cumulativePct.toFixed(1)}%`}{' '}
                <span className="text-sm font-semibold text-[#E8CA7A]">
                  (Grade: {loading ? '—' : cumulativeGrade})
                </span>
              </h2>
            </div>
          </div>

          {data?.student && (
            <div className="rounded-xl bg-white/10 px-4 py-2 text-xs">
              <p className="font-semibold text-white">
                {data.student.firstName} {data.student.lastName}
              </p>
              <p className="text-[#E8CA7A]">
                Current: {data.student.className} — Section {data.student.section}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Current Year Live Computed Summary */}
      {current && (
        <div className="prestige-card rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F3F6] pb-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-[#8C6A22]" weight="duotone" />
              <div>
                <h3 className="font-heading text-sm font-bold text-[#0A2240]">
                  Current Academic Year — {current.className} ({current.academicYear})
                </h3>
                <p className="text-xs text-[#64748B]">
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
            <p className="mt-3 text-xs text-[#64748B]">
              No subject marks have been entered for the current term yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#64748B]">Marks Obtained</p>
                <p className="font-tabular mt-1 text-base font-bold text-[#0A2240]">
                  {current.totalMarksObtained} / {current.totalMaxMarks}
                </p>
              </div>
              <div className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#64748B]">Percentage</p>
                <p className="font-tabular mt-1 text-base font-bold text-[#0A2240]">
                  {Number(current.percentage).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#64748B]">Overall Grade</p>
                <p className="font-heading mt-1 text-base font-bold text-[#8C6A22]">{current.grade}</p>
              </div>
              <div className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#64748B]">Assessments Graded</p>
                <p className="font-tabular mt-1 text-base font-bold text-[#0A2240]">
                  {current.assessmentsCount}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Past / Completed Class History */}
      <div className="prestige-card overflow-hidden rounded-xl">
        <div className="flex items-center gap-2 border-b border-[#E6E8EC] bg-[#FAF9F6] px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#0A2240]">
          <Trophy className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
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
                  <tr key={row.id} className="hover:bg-[#FAF9F6]">
                    <td className="font-tabular px-4 py-3 font-bold text-[#0A2240]">
                      {row.academicYear}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A2240]">
                      {row.className}
                      {row.section ? ` (${row.section})` : ''}
                    </td>
                    <td className="font-tabular px-4 py-3 text-[#334155]">
                      {row.totalMarksObtained} / {row.totalMaxMarks}
                    </td>
                    <td className="font-tabular px-4 py-3 font-bold text-[#0A2240]">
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
