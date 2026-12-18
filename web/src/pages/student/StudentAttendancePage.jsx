import { useCallback, useEffect, useState } from 'react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getRowTheme(status) {
  if (status === 'PRESENT') {
    return {
      row: 'bg-[#ECFDF5] border-l-4 border-[#047857] text-[#047857]',
      pill: 'bg-[#047857] text-white',
      label: 'Present',
    };
  }
  if (status === 'ABSENT') {
    return {
      row: 'bg-[#FEF2F2] border-l-4 border-[#B91C1C] text-[#B91C1C]',
      pill: 'bg-[#B91C1C] text-white',
      label: 'Absent',
    };
  }
  if (status === 'ON_LEAVE') {
    return {
      row: 'bg-[#FFFBEB] border-l-4 border-[#B45309] text-[#B45309]',
      pill: 'bg-[#B45309] text-white',
      label: 'On Leave',
    };
  }
  if (status === 'HALF_DAY') {
    return {
      row: 'bg-[#EFF6FF] border-l-4 border-[#1D4ED8] text-[#1D4ED8]',
      pill: 'bg-[#1D4ED8] text-white',
      label: 'Half Day',
    };
  }
  return {
    row: 'bg-slate-50 border-l-4 border-slate-400 text-[#334155]',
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
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">My Attendance</h1>
          <p className="text-xs text-[#64748B]">
            Day-wise attendance log — green rows indicate Present, red rows indicate Absent
          </p>
        </div>

        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240]"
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
            className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240]"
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
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Summary Bar */}
      <div className="prestige-card rounded-xl p-4">
        <div className="flex items-center justify-between text-xs font-semibold text-[#0A2240]">
          <span>Overall Attendance Rate</span>
          <span className="font-tabular">{pct}%</span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${
              pct >= 75 ? 'bg-[#047857]' : pct >= 50 ? 'bg-[#C89B3C]' : 'bg-[#B91C1C]'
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
            className="prestige-card rounded-xl border-l-4 border-l-[#C89B3C] p-3.5"
          >
            <p className="text-[11px] text-[#64748B]">{c.label}</p>
            <p className="font-tabular mt-1 text-xl font-bold text-[#0A2240]">{c.value}</p>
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
