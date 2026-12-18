import { useCallback, useEffect, useState } from 'react';
import { ArrowsClockwise, Calendar, Clock, Plus, SignIn, SignOut } from '@phosphor-icons/react';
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
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">
            Welcome, {user?.firstName || user?.name}
          </h1>
          <p className="text-xs text-[#64748B]">
            Staff ID: <span className="font-tabular font-semibold text-[#0A2240]">{user?.staffId || 'N/A'}</span> • Role:{' '}
            {user?.employeeRole || 'STAFF'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-3 py-1.5 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
        >
          <ArrowsClockwise className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857]">
          {notice}
        </div>
      )}

      {/* Today's Attendance Quick Punch Widget */}
      <div className="prestige-card flex flex-wrap items-center justify-between gap-4 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
            <Clock className="h-5 w-5" weight="duotone" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-sm font-semibold text-[#0A2240]">Today&apos;s Attendance</h2>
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
            <p className="mt-1 text-xs text-[#64748B]">
              In: <strong className="font-tabular text-[#0A2240]">{formatTime(today.punchInTime)}</strong> • Out:{' '}
              <strong className="font-tabular text-[#0A2240]">{formatTime(today.punchOutTime)}</strong>
              {today.workHours !== null && today.workHours !== undefined && (
                <>
                  {' '}
                  • Hours: <strong className="font-tabular text-[#0A2240]">{today.workHours} hrs</strong>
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
            >
              <SignIn className="h-3.5 w-3.5" />
              <span>{punching ? 'Recording...' : 'Punch In'}</span>
            </button>
          )}
          {today.punchedIn && !today.punchedOut && (
            <button
              type="button"
              disabled={punching || loading}
              onClick={() => handlePunch('out')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C89B3C] px-4 py-2 text-xs font-semibold text-[#0A2240] transition-colors hover:bg-[#E8CA7A] disabled:opacity-60"
            >
              <SignOut className="h-3.5 w-3.5" />
              <span>{punching ? 'Recording...' : 'Punch Out'}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="prestige-card rounded-xl border-l-4 border-l-[#C89B3C] p-4">
            <p className="text-xs font-medium text-[#64748B]">{card.label}</p>
            <p className="font-tabular mt-2 text-2xl font-bold text-[#0A2240]">
              {loading && !data ? '—' : card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Upcoming Holidays */}
      <div className="prestige-card rounded-xl p-5">
        <div className="mb-3 flex items-center gap-2 border-b border-[#F1F3F6] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
            <Calendar className="h-4 w-4" weight="duotone" />
          </span>
          <h2 className="font-heading text-sm font-semibold text-[#0A2240]">Upcoming Holidays</h2>
        </div>
        {holidays.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#E6E8EC] bg-[#FAF9F6] py-4 text-center text-xs text-[#64748B]">
            No upcoming holidays scheduled.
          </p>
        ) : (
          <div className="divide-y divide-[#F1F3F6]">
            {holidays.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-[#0A2240]">{h.title}</p>
                  {h.description && <p className="text-[#64748B]">{h.description}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-[#E6D5A9] bg-[#FBF6EA] px-2.5 py-0.5 text-[11px] font-medium text-[#0A2240]">
                    {h.type}
                  </span>
                  <span className="font-tabular font-medium text-[#334155]">{formatDate(h.date)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
