import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Clock, LogIn, LogOut, RefreshCw } from 'lucide-react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function formatTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(dateVal) {
  if (!dateVal) return '—';
  return new Date(dateVal).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function StaffDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.getDashboard();
      setData(res.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load staff dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handlePunch = async (action) => {
    setError('');
    setNotice('');
    setPunching(true);
    try {
      if (action === 'in') {
        await staffApi.punchIn({});
        setNotice('Punched in for today.');
      } else {
        await staffApi.punchOut({});
        setNotice('Punched out for today.');
      }
      await loadDashboard();
    } catch (err) {
      setError(extractApiError(err, 'Unable to record attendance punch.'));
    } finally {
      setPunching(false);
    }
  };

  const today = data?.todayAttendance || {};
  const monthSummary = data?.monthSummary || {};
  const latestPayslip = data?.latestPayslip;
  const holidays = data?.upcomingHolidays || [];

  const cards = [
    {
      label: 'Month Present Days',
      value: (monthSummary.present || 0) + (monthSummary.halfDay ? monthSummary.halfDay * 0.5 : 0),
    },
    {
      label: 'Leaves Taken / Pending',
      value: `${monthSummary.onLeave || 0} / ${data?.pendingLeavesCount ?? 0}`,
    },
    {
      label: 'Latest Net Salary',
      value: latestPayslip
        ? Number(latestPayslip.netSalary || 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
        : '—',
    },
    {
      label: 'Open Support Tickets',
      value: data?.openTicketsCount ?? 0,
    },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Welcome, {user?.firstName || user?.name}
          </h1>
          <p className="text-xs text-slate-500">
            Staff ID: <span className="font-mono">{user?.staffId || 'N/A'}</span> • Role:{' '}
            {user?.employeeRole || 'STAFF'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {/* Today's Attendance Quick Punch Widget */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Today&apos;s Attendance</h2>
              <StatusBadge
                label={
                  today.punchedOut
                    ? today.status || 'Completed'
                    : today.punchedIn
                      ? 'Punched In'
                      : 'Not Punched In'
                }
                tone={today.punchedOut ? 'success' : today.punchedIn ? 'warning' : 'neutral'}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              In: <strong>{formatTime(today.punchInTime)}</strong> • Out:{' '}
              <strong>{formatTime(today.punchOutTime)}</strong>
              {today.workHours !== null && today.workHours !== undefined && (
                <>
                  {' '}
                  • Hours: <strong>{today.workHours} hrs</strong>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {!today.punchedIn && (
            <button
              type="button"
              disabled={punching || loading}
              onClick={() => handlePunch('in')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{punching ? 'Recording...' : 'Punch In'}</span>
            </button>
          )}
          {today.punchedIn && !today.punchedOut && (
            <button
              type="button"
              disabled={punching || loading}
              onClick={() => handlePunch('out')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{punching ? 'Recording...' : 'Punch Out'}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {loading && !data ? '—' : card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Upcoming Holidays */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-semibold text-slate-900">Upcoming Holidays</h2>
        </div>
        {holidays.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 py-4 text-center text-xs text-slate-500">
            No upcoming holidays scheduled.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {holidays.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-slate-900">{h.title}</p>
                  {h.description && <p className="text-slate-500">{h.description}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">
                    {h.type}
                  </span>
                  <span className="font-medium text-slate-700">{formatDate(h.date)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
