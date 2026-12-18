import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  ArrowRight,
  ArrowsClockwise,
  CalendarCheck,
  ChalkboardTeacher,
  ChartBar,
  CheckCircle,
  Clock,
  CurrencyInr,
  GraduationCap,
  Newspaper,
  WarningCircle,
} from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';
import { DashboardBlock } from '../../components/DashboardBlock.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

const FEE_PIE_COLORS = ['#0A2240', '#C89B3C', '#059669'];
const STAFF_PIE_COLORS = ['#0A2240', '#C89B3C', '#2563EB', '#059669', '#64748B', '#8C6A22'];

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[#E6E8EC] bg-white px-3 py-2 text-xs shadow-lg">
      {label && <p className="mb-1 font-semibold text-[#0A2240]">{label}</p>}
      {payload.map((entry) => (
        <p key={entry.name} className="font-tabular font-medium text-[#334155]">
          {entry.name}: {formatInr(entry.value)}
        </p>
      ))}
    </div>
  );
}

function CountTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[#E6E8EC] bg-white px-3 py-2 text-xs shadow-lg">
      {label && <p className="mb-1 font-semibold text-[#0A2240]">{label}</p>}
      {payload.map((entry) => (
        <p key={entry.name} className="font-tabular font-medium text-[#334155]">
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rightChartTab, setRightChartTab] = useState('staff'); // 'staff' | 'payroll'

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getDashboard();
      setData(res.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load institutional dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const kpis = data?.kpis || {};
  const pending = data?.pendingSummary || {};
  const feeBreakdownPie = data?.feeBreakdownPie || [];
  const studentsByClassBar = data?.studentsByClassBar || [];
  const staffByRoleOrDeptPie = data?.staffByRoleOrDeptPie || [];
  const attendanceTrend = data?.studentAttendanceLast7Days || [];
  const monthlyPayrollBar = data?.monthlyPayrollBar || [];
  const recentHappenings = data?.recentHappenings || [];
  const upcomingHolidays = data?.upcomingHolidays || [];

  const totalFeePieSum = feeBreakdownPie.reduce((sum, item) => sum + Number(item.value || 0), 0);
  const totalStaffPieSum = staffByRoleOrDeptPie.reduce(
    (sum, item) => sum + Number(item.count || 0),
    0
  );
  const hasPayrollData = monthlyPayrollBar.some((item) => Number(item.totalNet || 0) > 0);

  const approvalLinks = [
    {
      label: 'Fee Proof Verifications',
      count: pending.feeVerifications ?? 0,
      to: '/admin/fees?tab=verifications',
    },
    {
      label: 'Scholarship Cancellations',
      count: pending.scholarshipCancellations ?? 0,
      to: '/admin/facilities?tab=scholarships',
    },
    {
      label: 'Student Leaves',
      count: pending.studentLeaves ?? 0,
      to: '/admin/students?tab=leaves',
    },
    {
      label: 'Staff Leaves',
      count: pending.staffLeaves ?? 0,
      to: '/admin/teachers?tab=leaves',
    },
    {
      label: 'Open Support Tickets',
      count: pending.openTickets ?? 0,
      to: '/admin/support',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-bold text-[#0A2240]">
            Executive Analytics Overview
          </h1>
          <p className="text-xs text-[#64748B]">
            Real-time student strength, fee collections, attendance trends, payroll, and pending queues
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E8EC] bg-white px-3.5 py-2 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA] disabled:opacity-60"
        >
          <ArrowsClockwise className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Top KPI Row */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          to="/admin/students"
          className="prestige-card rounded-xl p-4 transition-colors hover:border-[#C89B3C]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#64748B]">Active Students</p>
              <p className="font-tabular mt-1.5 text-2xl font-bold text-[#0A2240]">
                {loading && !data ? '—' : kpis.activeStudents ?? 0}
              </p>
              <p className="font-tabular mt-1 text-[11px] text-[#64748B]">
                Total enrolled: {kpis.totalStudents ?? 0} • Transport: {kpis.transportEnrolledCount ?? 0}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] text-[#0A2240]">
              <GraduationCap className="h-5 w-5" weight="duotone" />
            </span>
          </div>
        </Link>

        <Link
          to="/admin/teachers"
          className="prestige-card rounded-xl p-4 transition-colors hover:border-[#C89B3C]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#64748B]">Active Teachers &amp; Staff</p>
              <p className="font-tabular mt-1.5 text-2xl font-bold text-[#0A2240]">
                {loading && !data ? '—' : kpis.activeTeachers ?? 0}
              </p>
              <p className="font-tabular mt-1 text-[11px] text-[#64748B]">
                Total records: {kpis.totalTeachers ?? 0}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] text-[#0A2240]">
              <ChalkboardTeacher className="h-5 w-5" weight="duotone" />
            </span>
          </div>
        </Link>

        <Link
          to="/admin/fees"
          className="prestige-card rounded-xl p-4 transition-colors hover:border-[#C89B3C]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#64748B]">Fees Collected vs Pending</p>
              <p className="font-tabular mt-1.5 truncate text-2xl font-bold text-[#0A2240]">
                {loading && !data ? '—' : formatInr(kpis.totalFeeCollected)}
              </p>
              <p className="font-tabular mt-1 truncate text-[11px] text-[#8C6A22]">
                Pending: {formatInr(kpis.totalFeePending)}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
              <CurrencyInr className="h-5 w-5" weight="duotone" />
            </span>
          </div>
        </Link>

        <div
          className={`rounded-xl border p-4 ${
            (kpis.pendingApprovalsCount ?? 0) > 0
              ? 'border-[#E6D5A9] bg-[#FBF6EA]/75 shadow-[0_1px_2px_rgba(10,34,64,0.04)]'
              : 'prestige-card'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#64748B]">Pending Approvals</p>
              <p className="font-tabular mt-1.5 text-2xl font-bold text-[#0A2240]">
                {loading && !data ? '—' : kpis.pendingApprovalsCount ?? 0}
              </p>
              <p className="font-tabular mt-1 text-[11px] text-[#64748B]">
                Upcoming exams: {kpis.upcomingExamsCount ?? 0} • Posts: {kpis.happeningsCount ?? 0}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6D5A9] bg-white text-[#B45309]">
              {(kpis.pendingApprovalsCount ?? 0) > 0 ? (
                <WarningCircle className="h-5 w-5" weight="duotone" />
              ) : (
                <CheckCircle className="h-5 w-5 text-[#047857]" weight="duotone" />
              )}
            </span>
          </div>
        </div>
      </section>

      {/* Actionable Pending Approvals Strip */}
      <section className="prestige-card rounded-xl p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2240]">
            <Clock className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
            <span>Action Queues:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {approvalLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  item.count > 0
                    ? 'border-[#E6D5A9] bg-[#FBF6EA] text-[#0A2240] hover:border-[#C89B3C]'
                    : 'border-[#E6E8EC] bg-[#FAF9F6] text-[#64748B] hover:border-[#C89B3C] hover:text-[#0A2240]'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`font-tabular rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    item.count > 0
                      ? 'bg-[#0A2240] text-[#E8CA7A]'
                      : 'bg-white text-[#64748B]'
                  }`}
                >
                  {item.count}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Charts Row 1: Fee Distribution Donut + Students by Class Bar */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="prestige-card rounded-xl p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-sm font-bold text-[#0A2240]">
                Fee Collection &amp; Scholarship Distribution
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Live financial split across collected tuition/transport, pending dues &amp; concessions
              </p>
            </div>
            <Link
              to="/admin/fees"
              className="text-xs font-semibold text-[#8C6A22] hover:underline"
            >
              Manage Fees →
            </Link>
          </div>

          {totalFeePieSum <= 0 ? (
            <div className="flex h-[250px] items-center justify-center rounded-xl border border-dashed border-[#E6E8EC] bg-[#FAF9F6] text-xs text-[#64748B]">
              No fee records generated yet.
            </div>
          ) : (
            <div className="grid items-center gap-4 sm:grid-cols-12">
              <div className="h-[240px] min-w-0 sm:col-span-7">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={feeBreakdownPie}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={84}
                      paddingAngle={2}
                    >
                      {feeBreakdownPie.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={FEE_PIE_COLORS[idx % FEE_PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CurrencyTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 sm:col-span-5">
                {feeBreakdownPie.map((item, idx) => {
                  const pct =
                    totalFeePieSum > 0
                      ? ((Number(item.value || 0) / totalFeePieSum) * 100).toFixed(1)
                      : '0.0';
                  return (
                    <div
                      key={item.name}
                      className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: FEE_PIE_COLORS[idx % FEE_PIE_COLORS.length],
                          }}
                        />
                        <span className="truncate text-[11px] font-medium text-[#334155]">
                          {item.name}
                        </span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between gap-2">
                        <span className="font-tabular text-xs font-bold text-[#0A2240]">
                          {formatInr(item.value)}
                        </span>
                        <span className="font-tabular text-[10px] font-semibold text-[#64748B]">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="prestige-card rounded-xl p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-sm font-bold text-[#0A2240]">
                Active Students by Class
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Class-wise enrollment count across active school rosters
              </p>
            </div>
            <Link
              to="/admin/students"
              className="text-xs font-semibold text-[#8C6A22] hover:underline"
            >
              View Directory →
            </Link>
          </div>

          {studentsByClassBar.length === 0 ? (
            <div className="flex h-[250px] items-center justify-center rounded-xl border border-dashed border-[#E6E8EC] bg-[#FAF9F6] text-xs text-[#64748B]">
              No active student enrollments yet.
            </div>
          ) : (
            <div className="h-[250px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={studentsByClassBar}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
                  <XAxis
                    dataKey="className"
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={{ stroke: '#E6E8EC' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CountTooltip />} />
                  <Bar
                    dataKey="count"
                    name="Students"
                    fill="#0A2240"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Charts Row 2: 7-Day Student Attendance + Staff/Payroll Switcher */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="prestige-card rounded-xl p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-sm font-bold text-[#0A2240]">
                7-Day Student Attendance Trend
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Daily Present, Absent &amp; On-Leave student attendance marked across school
              </p>
            </div>
            <Link
              to="/admin/students?tab=attendance"
              className="text-xs font-semibold text-[#8C6A22] hover:underline"
            >
              Attendance Log →
            </Link>
          </div>

          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={attendanceTrend}
                margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#E6E8EC' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CountTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="present"
                  name="Present"
                  stackId="att"
                  fill="#059669"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="absent"
                  name="Absent"
                  stackId="att"
                  fill="#DC2626"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="onLeave"
                  name="On Leave"
                  stackId="att"
                  fill="#D97706"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="prestige-card rounded-xl p-5 lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-sm font-bold text-[#0A2240]">
                {rightChartTab === 'staff'
                  ? 'Faculty & Staff Distribution'
                  : 'Monthly Payroll Payouts (Last 6 Months)'}
              </h2>
              <p className="text-[11px] text-[#64748B]">
                {rightChartTab === 'staff'
                  ? 'Active personnel grouped by department or role'
                  : 'Total net monthly salary disbursements'}
              </p>
            </div>

            <div className="flex rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setRightChartTab('staff')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  rightChartTab === 'staff'
                    ? 'bg-[#0A2240] text-[#E8CA7A]'
                    : 'text-[#0A2240]'
                }`}
              >
                Staff Breakdown
              </button>
              <button
                type="button"
                onClick={() => setRightChartTab('payroll')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  rightChartTab === 'payroll'
                    ? 'bg-[#0A2240] text-[#E8CA7A]'
                    : 'text-[#0A2240]'
                }`}
              >
                Payroll Payouts
              </button>
            </div>
          </div>

          {rightChartTab === 'staff' ? (
            totalStaffPieSum <= 0 ? (
              <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-[#E6E8EC] bg-[#FAF9F6] text-xs text-[#64748B]">
                No active staff records yet.
              </div>
            ) : (
              <div className="grid items-center gap-4 sm:grid-cols-12">
                <div className="h-[245px] min-w-0 sm:col-span-7">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={staffByRoleOrDeptPie}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={82}
                        paddingAngle={2}
                      >
                        {staffByRoleOrDeptPie.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={STAFF_PIE_COLORS[idx % STAFF_PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<CountTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div
                  data-lenis-prevent
                  className="custom-scrollbar max-h-[240px] space-y-2 overflow-y-auto overscroll-contain sm:col-span-5"
                >
                  {staffByRoleOrDeptPie.map((item, idx) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] px-2.5 py-1.5 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              STAFF_PIE_COLORS[idx % STAFF_PIE_COLORS.length],
                          }}
                        />
                        <span className="truncate font-medium text-[#334155]">
                          {item.name}
                        </span>
                      </span>
                      <span className="font-tabular shrink-0 font-bold text-[#0A2240]">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : !hasPayrollData ? (
            <div className="flex h-[260px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#E6E8EC] bg-[#FAF9F6] text-xs text-[#64748B]">
              <ChartBar className="h-6 w-6 text-[#94A3B8]" />
              <span>No payroll runs recorded in the last 6 months.</span>
              <Link to="/admin/payroll" className="font-semibold text-[#8C6A22] hover:underline">
                Generate Monthly Payroll →
              </Link>
            </div>
          ) : (
            <div className="h-[260px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyPayrollBar}
                  margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={{ stroke: '#E6E8EC' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Bar
                    dataKey="totalNet"
                    name="Net Payout"
                    fill="#C89B3C"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Row: Recent Campus Happenings + Upcoming Holidays */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <DashboardBlock
            title="Recent Campus Happenings"
            icon={Newspaper}
            badge={recentHappenings.length}
            heightClass="h-[340px]"
            footer={
              <Link
                to="/admin/feed"
                className="inline-flex items-center gap-1 font-semibold text-[#8C6A22] hover:underline"
              >
                <span>Open Campus Feed Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            {recentHappenings.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#64748B]">
                No campus happenings published yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentHappenings.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-3"
                  >
                    {item.mediaType === 'IMAGE' && item.mediaUrl && (
                      <img
                        src={item.mediaUrl}
                        alt={item.title}
                        className="h-14 w-16 shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge label={item.category} tone="gold" />
                          <StatusBadge
                            label={
                              item.postedByRole === 'STAFF'
                                ? `Staff: ${item.postedByName}`
                                : 'Admin'
                            }
                            tone={item.postedByRole === 'STAFF' ? 'info' : 'navy'}
                          />
                        </div>
                        <span className="font-tabular text-[10px] text-[#64748B]">
                          {formatDate(item.eventDate)}
                        </span>
                      </div>
                      <h4 className="mt-1 truncate text-xs font-bold text-[#0A2240]">
                        {item.title}
                      </h4>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[#334155]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>

        <div className="lg:col-span-6">
          <DashboardBlock
            title="Upcoming School Holidays"
            icon={CalendarCheck}
            badge={upcomingHolidays.length}
            heightClass="h-[340px]"
            footer={
              <Link
                to="/admin/feed?tab=holidays"
                className="inline-flex items-center gap-1 font-semibold text-[#8C6A22] hover:underline"
              >
                <span>Manage School Holidays</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            {upcomingHolidays.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#64748B]">
                No upcoming holidays scheduled.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingHolidays.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#0A2240]">{h.title}</p>
                      {h.description && (
                        <p className="truncate text-[11px] text-[#64748B]">{h.description}</p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-tabular text-[11px] font-semibold text-[#8C6A22]">
                        {formatDate(h.date)}
                      </p>
                      <StatusBadge label={h.type || 'HOLIDAY'} tone="navy" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>
      </section>
    </div>
  );
}
