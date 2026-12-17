import { useCallback, useEffect, useState } from 'react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function statusTone(status) {
  if (status === 'PRESENT') return 'success';
  if (status === 'HALF_DAY' || status === 'ON_LEAVE') return 'warning';
  if (status === 'ABSENT') return 'danger';
  return 'neutral';
}

export function StudentAttendancePage() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getUTCMonth() + 1));
  const [year, setYear] = useState(String(now.getUTCFullYear()));
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.getAttendance({
        ...(month ? { month: Number(month) } : {}),
        ...(year ? { year: Number(year) } : {}),
      });
      setRecords(res.data?.records || []);
      setSummary(res.data?.summary || {});
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch attendance.'));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">My Attendance</h1>
          <p className="text-xs text-slate-500">Monthly attendance summary and daily status logs</p>
        </div>

        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            <option value="">All Months</option>
            {MONTHS.map((m, idx) => (
              <option key={m} value={String(idx + 1)}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            {[now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1].map(
              (y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Attendance %', value: `${summary.percentage ?? 0}%` },
          { label: 'Present', value: summary.present ?? 0 },
          { label: 'Half Day', value: summary.halfDay ?? 0 },
          { label: 'On Leave', value: summary.onLeave ?? 0 },
          { label: 'Absent', value: summary.absent ?? 0 },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-4 shadow-xs">
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className="mt-2 text-2xl font-bold text-[#0B2545]">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-[#FAF6EC] text-[#0B2545]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                    Loading attendance logs...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                    No attendance records for this period.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {new Date(r.date).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        timeZone: 'UTC',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={r.status} tone={statusTone(r.status)} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.remarks || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
