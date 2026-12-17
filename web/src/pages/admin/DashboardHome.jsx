import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  CalendarDays,
  Clock,
  GraduationCap,
  LifeBuoy,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';

const PIE_COLORS = ['#0B2545', '#C5A059', '#143866', '#DEBF81', '#85662D'];

function formatShortDate(dateValue) {
  if (!dateValue) return '-';
  return new Date(dateValue).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function DashboardHome() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getDashboard();
      setData(res.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = data?.stats || {};
  const departmentChartData = (data?.employeeByDepartment || []).filter((d) => d.count > 0);
  const attendanceChartData = (data?.attendanceSummaryLast7Days || []).map((item) => ({
    ...item,
    shortDate: item.date.slice(5),
  }));
  const upcomingHolidays = data?.upcomingHolidays || [];

  const kpis = [
    { label: 'Total Employees', value: stats.totalEmployees ?? 0, icon: Users },
    { label: 'Active Staff', value: stats.activeEmployees ?? 0, icon: UserCheck },
    { label: 'Departments', value: stats.totalDepartments ?? 0, icon: Building2 },
    { label: 'Total Students', value: stats.totalStudents ?? 0, icon: GraduationCap },
    { label: 'Pending Leaves', value: stats.pendingLeavesCount ?? 0, icon: Clock },
    { label: 'Open Tickets', value: stats.openTicketsCount ?? 0, icon: LifeBuoy },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">Admin Dashboard</h1>
          <p className="text-xs text-slate-500">
            Live institutional metrics • Today Present:{' '}
            <strong className="text-[#0B2545]">{stats.todayPresentStaff ?? 0}</strong> | Absent:{' '}
            <strong className="text-[#0B2545]">{stats.todayAbsentStaff ?? 0}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E9F2] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC] disabled:opacity-60"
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

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0B2545]">
                {loading && !data ? '—' : item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
          <h2 className="mb-1 text-sm font-semibold text-[#0B2545]">
            Employee Distribution by Department
          </h2>
          <p className="mb-4 text-xs text-slate-500">Current headcount across departments</p>

          {departmentChartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-[#E5E9F2] bg-[#FAF6EC]/40 text-xs text-slate-500">
              No employees assigned to departments yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={departmentChartData}
                    dataKey="count"
                    nameKey="department"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {departmentChartData.map((entry, idx) => (
                      <Cell
                        key={entry.department}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
          <h2 className="mb-1 text-sm font-semibold text-[#0B2545]">
            7-Day Staff Attendance Summary
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Daily present, absent, and on-leave counts
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F2" />
                <XAxis dataKey="shortDate" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#334155' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="present" name="Present" fill="#0B2545" radius={[4, 4, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#C5A059" radius={[4, 4, 0, 0]} />
                <Bar dataKey="onLeave" name="On Leave" fill="#85662D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming Holidays */}
      <div className="rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
              <CalendarDays className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold text-[#0B2545]">Upcoming Holidays</h2>
          </div>
          <span className="text-xs text-slate-500">
            Total upcoming: <strong className="text-[#0B2545]">{stats.upcomingHolidaysCount ?? 0}</strong>
          </span>
        </div>

        {upcomingHolidays.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#E5E9F2] bg-[#FAF6EC]/40 px-4 py-4 text-center text-xs text-slate-500">
            No upcoming holidays configured yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {upcomingHolidays.map((holiday) => (
              <div
                key={holiday.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-[#0B2545]">{holiday.title}</p>
                  {holiday.description && (
                    <p className="text-slate-500">{holiday.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-[#F2E6CA] bg-[#FAF6EC] px-2.5 py-0.5 text-[11px] font-medium text-[#0B2545]">
                    {holiday.type}
                  </span>
                  <span className="font-medium text-slate-700">
                    {formatShortDate(holiday.date)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
