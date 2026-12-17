import { useCallback, useEffect, useState } from 'react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getRowTheme(status) {
  if (status === 'PRESENT') {
    return {
      row: 'bg-emerald-50 border-l-4 border-emerald-500 text-emerald-900',
      pill: 'bg-emerald-600 text-white',
      label: 'Present',
    };
  }
  if (status === 'ABSENT') {
    return {
      row: 'bg-red-50 border-l-4 border-red-500 text-red-900',
      pill: 'bg-red-600 text-white',
      label: 'Absent',
    };
  }
  if (status === 'ON_LEAVE') {
    return {
      row: 'bg-amber-50 border-l-4 border-amber-500 text-amber-900',
      pill: 'bg-amber-600 text-white',
      label: 'On Leave',
    };
  }
  if (status === 'HALF_DAY') {
    return {
      row: 'bg-sky-50 border-l-4 border-sky-500 text-sky-900',
      pill: 'bg-sky-600 text-white',
      label: 'Half Day',
    };
  }
  return {
    row: 'bg-slate-50 border-l-4 border-slate-400 text-slate-800',
    pill: 'bg-slate-600 text-white',
    label: status || 'Holiday',
  };
}

function formatDayAndDate(dateValue) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return { day: '-', date: '-' };
  return {
    day: d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }),
    date: d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  };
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

  const pct = Math.min(100, Math.max(0, Number(summary.percentage ?? 0)));

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">My Attendance</h1>
          <p className="text-xs text-slate-500">
            Day-wise attendance log — green rows indicate Present, red rows indicate Absent
          </p>
        </div>

        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0B2545]"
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
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0B2545]"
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

      {/* Summary Bar */}
      <div className="rounded-2xl border border-[#E5E9F2] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-semibold text-[#0B2545]">
          <span>Overall Attendance Rate</span>
          <span>{pct}%</span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${
              pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Attendance %', value: `${summary.percentage ?? 0}%` },
          { label: 'Present', value: summary.present ?? 0 },
          { label: 'Half Day', value: summary.halfDay ?? 0 },
          { label: 'On Leave', value: summary.onLeave ?? 0 },
          { label: 'Absent', value: summary.absent ?? 0 },
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-3.5 shadow-xs"
          >
            <p className="text-[11px] text-slate-500">{c.label}</p>
            <p className="mt-1 text-xl font-bold text-[#0B2545]">{c.value}</p>
          </div>
        ))}
      </div>

      {/* Day-Wise Color-Coded Row List */}
      <div className="space-y-2">
        {loading ? (
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
            Loading daily attendance logs...
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
            No attendance records marked for this period.
          </div>
        ) : (
          records.map((r) => {
            const theme = getRowTheme(r.status);
            const { day, date } = formatDayAndDate(r.date);
            return (
              <div
                key={r.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 shadow-xs ${theme.row}`}
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex min-w-[42px] items-center justify-center rounded-lg bg-white/80 px-2 py-1 text-[11px] font-bold uppercase shadow-2xs">
                    {day}
                  </span>
                  <div>
                    <p className="text-xs font-bold">{date}</p>
                    <p className="text-[11px] opacity-80">
                      {r.remarks || (r.markedBy ? `Marked by ${r.markedBy}` : 'Daily Attendance')}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold ${theme.pill}`}
                >
                  {theme.label}
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
