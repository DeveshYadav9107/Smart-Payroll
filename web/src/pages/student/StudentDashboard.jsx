import { useCallback, useEffect, useState } from 'react';
import { Bell, CalendarDays, RefreshCw } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function money(val) {
  return Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.getDashboard();
      setData(res.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load student dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const attendance = data?.attendance || {};
  const fees = data?.fees || {};
  const exams = data?.upcomingExams || [];
  const notices = data?.latestNotifications || [];
  const todayTimetable = data?.todayTimetable || [];

  const cards = [
    { label: 'Attendance %', value: `${attendance.percentage ?? 0}%` },
    { label: 'Pending Fees', value: money(fees.totalPending) },
    { label: 'Upcoming Exams', value: exams.length },
    { label: 'Latest Notices', value: notices.length },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">
            Welcome, {user?.firstName || user?.name}
          </h1>
          <p className="text-xs text-slate-500">
            Roll #: <span className="font-mono font-medium text-[#0B2545]">{user?.rollNumber || 'N/A'}</span> • Class:{' '}
            {user?.className || '-'}-{user?.section || ''} ({user?.academicYear || ''})
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E9F2] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className="mt-2 text-2xl font-bold text-[#0B2545]">
              {loading && !data ? '—' : card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Today's Timetable */}
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
              <CalendarDays className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold text-[#0B2545]">Today&apos;s Classes</h2>
          </div>
          {todayTimetable.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#E5E9F2] bg-[#FAF6EC]/40 py-5 text-center text-xs text-slate-500">
              No classes scheduled for today.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {todayTimetable.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#0B2545]">
                      P{slot.periodNumber}: {slot.subject}
                    </p>
                    <p className="text-slate-500">
                      {slot.teacherName || 'TBA'} {slot.roomNumber ? `• Room ${slot.roomNumber}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-[#0B2545]">
                    {slot.startTime} - {slot.endTime}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Notices */}
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
              <Bell className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold text-[#0B2545]">Recent Notices</h2>
          </div>
          {notices.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#E5E9F2] bg-[#FAF6EC]/40 py-5 text-center text-xs text-slate-500">
              No announcements posted yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {notices.map((n) => (
                <div key={n.id} className="space-y-1 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#0B2545]">{n.title}</p>
                    <StatusBadge
                      label={n.isGlobal ? 'Global' : n.targetClass ? `Class ${n.targetClass}` : 'Students'}
                      tone={n.isGlobal ? 'success' : 'neutral'}
                    />
                  </div>
                  <p className="text-slate-600">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
