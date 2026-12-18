import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowsClockwise,
  Calendar,
  CalendarCheck,
  CheckSquare,
  ClipboardText,
  Clock,
  FileText,
  Megaphone,
  Newspaper,
  Question,
  User,
  Wallet,
} from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function formatMoney(v) {
  return `₹${Number(v || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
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

const MOBILE_TILES = [
  {
    to: '/staff/timetable',
    label: 'My Timetable',
    subtitle: 'Periods & absent notice',
    icon: Clock,
  },
  {
    to: '/staff/student-attendance',
    label: 'Class Attendance',
    subtitle: 'Period 1 marking',
    icon: CheckSquare,
  },
  {
    to: '/staff/marks',
    label: 'Student Marks',
    subtitle: 'Assigned exams & grades',
    icon: ClipboardText,
  },
  {
    to: '/staff/announcements',
    label: 'Announcements',
    subtitle: 'Post class updates',
    icon: Megaphone,
  },
  {
    to: '/staff/happenings',
    label: 'Happenings',
    subtitle: 'Campus feed & media',
    icon: Newspaper,
  },
  {
    to: '/staff/payslips',
    label: 'Salary & Payslips',
    subtitle: 'Monthly salary slips',
    icon: Wallet,
  },
  {
    to: '/staff/leaves',
    label: 'Leave Management',
    subtitle: 'Apply & track leaves',
    icon: Calendar,
  },
  {
    to: '/staff/documents',
    label: 'My Documents',
    subtitle: 'Certificates & files',
    icon: FileText,
  },
  {
    to: '/staff/support',
    label: 'Help & Support',
    subtitle: 'Raise HR/IT tickets',
    icon: Question,
  },
  {
    to: '/staff/profile',
    label: 'My Profile',
    subtitle: 'Details & photo',
    icon: User,
  },
];

export function StaffDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [todayTimetable, setTodayTimetable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const todayYmd = new Date().toISOString().slice(0, 10);
      const [dashRes, ttRes] = await Promise.allSettled([
        staffApi.getDashboard(),
        staffApi.getTimetable({ date: todayYmd }),
      ]);
      if (dashRes.status === 'fulfilled') {
        setData(dashRes.value?.data || null);
      } else {
        throw dashRes.reason;
      }
      if (ttRes.status === 'fulfilled') {
        setTodayTimetable(ttRes.value?.data?.selectedDateSchedule || []);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load staff dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const holidays = data?.upcomingHolidays || [];
  const firstPeriodToday = data?.firstPeriodClassesToday || [];

  const stats = [
    {
      label: "Today's Classes",
      value: data?.todayClassesCount ?? todayTimetable.length,
    },
    {
      label: 'Assigned Subjects',
      value: data?.assignedSubjectsCount ?? 0,
    },
    {
      label: 'Pending Leaves',
      value: data?.pendingLeavesCount ?? 0,
    },
    {
      label: 'Latest Net Pay',
      value: data?.latestPayslip ? formatMoney(data.latestPayslip.netSalary) : '—',
    },
  ];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">
            Welcome, {data?.staff?.firstName || user?.name}
          </h1>
          <p className="font-tabular text-xs text-[#64748B]">
            {data?.staff?.staffId || user?.staffId || user?.userId}
            {data?.staff?.designation ? ` • ${data.staff.designation}` : ''}
            {data?.staff?.departmentName ? ` • ${data.staff.departmentName}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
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

      {/* Teacher Summary Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="prestige-card rounded-xl p-3.5">
            <p className="text-[11px] font-medium text-[#64748B]">{s.label}</p>
            <p className="font-tabular mt-1 text-lg font-bold text-[#0A2240]">
              {loading && !data ? '—' : s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Period 1 Quick Alert if eligible today */}
      {firstPeriodToday.length > 0 && (
        <Link
          to="/staff/student-attendance"
          className="flex items-center justify-between gap-2 rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] px-4 py-2.5 text-xs font-semibold text-[#0A2240]"
        >
          <span className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
            <span>
              Period 1 Attendance Open:{' '}
              {firstPeriodToday.map((c) => `${c.className}-${c.section}`).join(', ')}
            </span>
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#8C6A22]" />
        </Link>
      )}

      {/* Today's Classes Preview */}
      <div className="prestige-card rounded-xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
            <h2 className="font-heading text-sm font-semibold text-[#0A2240]">
              Today&apos;s Teaching Schedule
            </h2>
          </div>
          <Link
            to="/staff/timetable"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C6A22]"
          >
            <span>Manage</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {loading && !data ? (
          <p className="py-4 text-center text-xs text-[#64748B]">Loading periods...</p>
        ) : todayTimetable.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E6E8EC] py-5 text-center text-xs text-[#64748B]">
            No teaching periods scheduled today.
          </p>
        ) : (
          <div className="space-y-2">
            {todayTimetable.map((slot) => (
              <div
                key={slot.id}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                  slot.isTeacherAbsent
                    ? 'border-[#FECACA] bg-[#FEF2F2]/70'
                    : 'border-[#E6E8EC] bg-[#FAF9F6]'
                }`}
              >
                <div>
                  <p className="font-semibold text-[#0A2240]">
                    P{slot.periodNumber}: Class {slot.className}-{slot.section} ({slot.subject})
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {slot.roomNumber ? `Room ${slot.roomNumber}` : 'Classroom'}
                    {slot.isTeacherAbsent ? ' • Marked Absent' : ''}
                  </p>
                </div>
                <span className="font-tabular text-[11px] font-semibold text-[#8C6A22]">
                  {slot.startTime}–{slot.endTime}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Action Tile Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {MOBILE_TILES.map(({ to, label, subtitle, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="prestige-card flex flex-col justify-between rounded-xl p-3.5 transition-colors hover:border-[#C89B3C]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] text-[#0A2240]">
              <Icon className="h-4 w-4 text-[#0A2240]" weight="duotone" />
            </span>
            <div className="mt-2.5">
              <p className="font-heading text-xs font-bold text-[#0A2240]">{label}</p>
              <p className="mt-0.5 text-[10px] text-[#64748B]">{subtitle}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Upcoming Holidays */}
      <div className="prestige-card rounded-xl p-4">
        <div className="mb-3 flex items-center gap-2">
          <CalendarCheck className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
          <h2 className="font-heading text-sm font-semibold text-[#0A2240]">Upcoming Holidays</h2>
        </div>
        {holidays.length === 0 ? (
          <p className="text-xs text-[#64748B]">No upcoming holidays scheduled.</p>
        ) : (
          <div className="space-y-2">
            {holidays.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between rounded-lg border border-[#F1F3F6] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#0A2240]">{h.title}</p>
                  <p className="font-tabular text-[11px] text-[#64748B]">{formatDate(h.date)}</p>
                </div>
                <StatusBadge label={h.type || 'HOLIDAY'} tone="navy" />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
