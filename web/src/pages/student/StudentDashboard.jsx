import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowsClockwise,
  Bell,
  BookOpen,
  Bus,
  Calendar,
  ClipboardText,
  FileText,
  GraduationCap,
  Newspaper,
  Receipt,
  Trophy,
  WarningCircle,
} from '@phosphor-icons/react';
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
      icon: FileText,
      badge: null,
    },
    {
      label: 'Attendance',
      to: '/student/attendance',
      icon: Calendar,
      badge: data ? `${Math.round(Number(data.attendancePercentage ?? 0))}%` : null,
    },
    {
      label: 'Marks',
      to: '/student/marks',
      icon: ClipboardText,
      badge: data ? String(data.marksCount ?? 0) : null,
    },
    {
      label: 'Results',
      to: '/student/results',
      icon: GraduationCap,
      badge:
        data && Number(data.overallResultPercentage || 0) > 0
          ? `${Number(data.overallResultPercentage).toFixed(1)}%`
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
      icon: Trophy,
      badge: null,
    },
  ];

  return (
    <section className="space-y-5">
      {/* Header Welcome Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-heading text-sm font-bold text-[#0A2240] sm:text-base">
            Welcome, {user?.firstName || user?.name}
          </p>
          <p className="text-xs text-[#64748B]">
            Roll #:{' '}
            <span className="font-tabular font-semibold text-[#0A2240]">
              {user?.rollNumber || 'N/A'}
            </span>{' '}
            • Class {user?.className || '-'} — Section {user?.section || '-'}{' '}
            {user?.academicYear ? `(${user.academicYear})` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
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

      {/* Today's Timetable Card */}
      <div className="prestige-card rounded-xl p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between border-b border-[#F1F3F6] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
              <Calendar className="h-4 w-4" weight="duotone" />
            </span>
            <h2 className="font-heading text-sm font-semibold text-[#0A2240]">
              Today&apos;s Timetable
            </h2>
          </div>
          <Link
            to="/student/timetable"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C6A22] hover:underline"
          >
            <span>Full Week</span>
            <ArrowRight className="h-3 w-3" weight="bold" />
          </Link>
        </div>

        {loading && !data ? (
          <p className="py-5 text-center text-xs text-[#64748B]">Loading timetable...</p>
        ) : todayTimetable.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E6E8EC] bg-[#FAF9F6] py-6 text-center text-xs font-medium text-[#64748B]">
            No Timetable Available
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {todayTimetable.map((slot) => (
              <div
                key={slot.id}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                  slot.isTeacherAbsent
                    ? 'border-[#FECACA] bg-[#FEF2F2]/80'
                    : 'border-[#E6E8EC] bg-[#FAF9F6]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-semibold text-[#0A2240]">
                      P{slot.periodNumber}: {slot.subject}
                    </p>
                    {slot.isTeacherAbsent && (
                      <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                        Teacher Absent
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    {slot.teacherName || 'Faculty TBA'}
                    {slot.roomNumber ? ` • Rm ${slot.roomNumber}` : ''}
                  </p>
                  {slot.isTeacherAbsent && slot.overrideNote && (
                    <p className="mt-0.5 text-[10px] font-medium text-[#B91C1C]">
                      {slot.overrideNote}
                    </p>
                  )}
                </div>
                <span className="font-tabular shrink-0 text-[11px] font-semibold text-[#8C6A22]">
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
          className="flex items-center justify-between gap-2 rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] px-4 py-2.5 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
        >
          <span className="flex items-center gap-2">
            <WarningCircle className="h-4 w-4 shrink-0 text-[#B45309]" weight="fill" />
            <span>
              Next Term Fee Due:{' '}
              <span className="font-tabular">{formatDueDate(data.nearestFeeDueDate)}</span>
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[#8C6A22] underline">
            <span>Pay Online</span>
            <ArrowRight className="h-3 w-3" weight="bold" />
          </span>
        </Link>
      )}

      {/* Quick Menu Tile Grid (3 cols on Mobile, 5 on Desktop) */}
      <div>
        <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
          Quick Menu
        </h2>
        <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-5">
          {tiles.map(({ label, to, icon: Icon, badge }) => (
            <Link
              key={to}
              to={to}
              className="prestige-card group relative flex flex-col items-center justify-between rounded-xl px-2.5 pt-5 pb-3 text-center transition-colors hover:border-[#C89B3C]"
            >
              {badge !== null && (
                <span className="font-tabular absolute top-2 right-2 rounded-full border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-0.5 text-[10px] font-bold text-[#8C6A22]">
                  {badge}
                </span>
              )}

              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] text-[#0A2240] transition-transform group-hover:scale-105">
                <Icon className="h-5 w-5 text-[#0A2240]" weight="duotone" />
              </div>

              <span className="w-full truncate rounded-lg bg-[#0A2240] px-2 py-1 text-[11px] font-semibold text-white">
                {label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Desktop Recent Happenings Preview Strip */}
      <div className="prestige-card hidden rounded-xl p-5 md:block">
        <div className="mb-3 flex items-center justify-between border-b border-[#F1F3F6] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
              <Newspaper className="h-4 w-4" weight="duotone" />
            </span>
            <h2 className="font-heading text-sm font-semibold text-[#0A2240]">
              Campus Happenings &amp; Achievements
            </h2>
          </div>
          <Link
            to="/student/happenings"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C6A22] hover:underline"
          >
            <span>View All Happenings</span>
            <ArrowRight className="h-3 w-3" weight="bold" />
          </Link>
        </div>

        {recentHappenings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E6E8EC] bg-[#FAF9F6] py-6 text-center text-xs text-[#64748B]">
            No school happenings or achievements published yet.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {recentHappenings.map((item) => (
              <Link
                key={item.id}
                to="/student/happenings"
                className="flex flex-col justify-between rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-3.5 transition-colors hover:border-[#C89B3C]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-[#8C6A22]">
                    <span>{item.category}</span>
                    <span className="font-tabular text-[#64748B]">
                      {formatDueDate(item.eventDate)}
                    </span>
                  </div>
                  <h3 className="font-heading mt-1.5 line-clamp-1 text-xs font-bold text-[#0A2240]">
                    {item.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[#334155]">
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
