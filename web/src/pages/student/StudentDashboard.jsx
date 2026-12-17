import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  Bus,
  CalendarDays,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  Newspaper,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';

function formatDueDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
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

  const todayTimetable = data?.todayTimetable || [];
  const recentHappenings = data?.recentHappenings || [];

  const tiles = [
    {
      label: 'Announce',
      to: '/student/notifications',
      icon: Bell,
      badge: data ? String(data.announcementsCount ?? 0) : null,
    },
    {
      label: 'Fee Statement',
      to: '/student/fee-statements',
      icon: FileSpreadsheet,
      badge: null,
    },
    {
      label: 'Attendance',
      to: '/student/attendance',
      icon: CalendarDays,
      badge: data ? `${Math.round(Number(data.attendancePercentage ?? 0))} %` : null,
    },
    {
      label: 'Marks',
      to: '/student/marks',
      icon: ClipboardCheck,
      badge: data ? String(data.marksCount ?? 0) : null,
    },
    {
      label: 'Results',
      to: '/student/results',
      icon: GraduationCap,
      badge:
        data && Number(data.overallResultPercentage || 0) > 0
          ? `${Number(data.overallResultPercentage).toFixed(1)} %`
          : null,
    },
    {
      label: 'Exams',
      to: '/student/exams',
      icon: BookOpen,
      badge: data ? String(data.upcomingExamsCount ?? 0) : null,
    },
    {
      label: 'Pay Fees',
      to: '/student/fees',
      icon: Receipt,
      badge:
        data?.fees?.totalPending > 0
          ? `₹${Math.round(Number(data.fees.totalPending)).toLocaleString('en-IN')}`
          : null,
    },
    {
      label: 'Transport',
      to: '/student/transport',
      icon: Bus,
      badge: null,
    },
    {
      label: 'Scholarships',
      to: '/student/scholarships',
      icon: Award,
      badge: null,
    },
  ];

  return (
    <section className="space-y-5">
      {/* Header Welcome Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[#0B2545] sm:text-base">
            Welcome, {user?.firstName || user?.name}
          </p>
          <p className="text-xs text-slate-500">
            Roll #: <span className="font-mono font-semibold text-[#0B2545]">{user?.rollNumber || 'N/A'}</span> •{' '}
            Class {user?.className || '-'} — Section {user?.section || '-'} ({user?.academicYear || ''})
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E9F2] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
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

      {/* Today's Timetable Card */}
      <div className="rounded-2xl border border-[#E5E9F2] bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
              <CalendarDays className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-bold text-[#0B2545]">Today&apos;s Timetable</h2>
          </div>
          <Link
            to="/student/timetable"
            className="text-xs font-semibold text-[#85662D] hover:underline"
          >
            Full Week →
          </Link>
        </div>

        {loading && !data ? (
          <p className="py-5 text-center text-xs text-slate-400">Loading timetable...</p>
        ) : todayTimetable.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E9F2] bg-[#FAF6EC]/40 py-6 text-center text-xs font-medium text-slate-500">
            No Timetable Available
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {todayTimetable.map((slot) => (
              <div
                key={slot.id}
                className="flex items-center justify-between rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/40 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-[#0B2545]">
                    P{slot.periodNumber}: {slot.subject}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {slot.teacherName || 'Faculty TBA'}
                    {slot.roomNumber ? ` • Rm ${slot.roomNumber}` : ''}
                  </p>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#85662D]">
                  {slot.startTime}–{slot.endTime}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fee Deadline Alert Strip */}
      {data?.nearestFeeDueDate && Number(data?.fees?.totalPending || 0) > 0 && (
        <Link
          to="/student/fees"
          className="flex items-center justify-between gap-2 rounded-xl border border-red-400 bg-red-50/90 px-4 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100/80"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>
              Last Date to Clear Next Term Fee: {formatDueDate(data.nearestFeeDueDate)}.
            </span>
          </span>
          <span className="shrink-0 underline">Pay Now →</span>
        </Link>
      )}

      {/* Quick Menu Tile Grid (3 cols on Mobile, 3-5 on Desktop) */}
      <div>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
          Quick Menu
        </h2>
        <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-5">
          {tiles.map(({ label, to, icon: Icon, badge }) => (
            <Link
              key={to}
              to={to}
              className="group relative flex flex-col items-center justify-between rounded-2xl border border-[#E3C68A]/70 bg-[#FAF6EC] px-2 pt-5 pb-3 text-center shadow-xs transition hover:border-[#C5A059] hover:shadow-md"
            >
              {badge !== null && (
                <span className="absolute top-2 right-2 rounded-full bg-[#0B2545] px-2 py-0.5 text-[10px] font-bold text-[#E3C68A] shadow-xs">
                  {badge}
                </span>
              )}

              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0B2545] shadow-xs ring-1 ring-[#E3C68A]/50 transition group-hover:scale-105">
                <Icon className="h-6 w-6 text-[#85662D]" />
              </div>

              <span className="w-full truncate rounded-full bg-gradient-to-r from-[#C5A059] to-[#DEBF81] px-2 py-1 text-[11px] font-bold text-[#0B2545]">
                {label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Desktop Recent Happenings Preview Strip */}
      <div className="hidden rounded-2xl border border-[#E5E9F2] bg-white p-5 shadow-xs md:block">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
              <Newspaper className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-bold text-[#0B2545]">Campus Happenings &amp; Achievements</h2>
          </div>
          <Link
            to="/student/happenings"
            className="text-xs font-semibold text-[#85662D] hover:underline"
          >
            View All Happenings →
          </Link>
        </div>

        {recentHappenings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E5E9F2] bg-[#FAF6EC]/30 py-6 text-center text-xs text-slate-500">
            No school happenings or achievements published yet.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {recentHappenings.map((item) => (
              <Link
                key={item.id}
                to="/student/happenings"
                className="flex flex-col justify-between rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/40 p-3.5 transition hover:border-[#C5A059]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-[#85662D]">
                    <span>{item.category}</span>
                    <span className="text-slate-400">
                      {formatDueDate(item.eventDate)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 line-clamp-1 text-xs font-bold text-[#0B2545]">
                    {item.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                    {item.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
