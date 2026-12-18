import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function money(val) {
  return Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function AdminReportsPage() {
  const now = new Date();
  const [activeTab, setActiveTab] = useState('payroll');
  const [month, setMonth] = useState(String(now.getUTCMonth() + 1));
  const [year, setYear] = useState(String(now.getUTCFullYear()));
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState([]);

  const [payrollReport, setPayrollReport] = useState(null);
  const [attendanceReport, setAttendanceReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .listDepartments()
      .then((res) => setDepartments(res.data?.departments || []))
      .catch(() => {});
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'payroll') {
        const res = await adminApi.getPayrollReport({
          month: Number(month),
          year: Number(year),
        });
        setPayrollReport(res.data || null);
      } else {
        const res = await adminApi.getAttendanceReport({
          month: Number(month),
          year: Number(year),
          ...(departmentId ? { departmentId } : {}),
        });
        setAttendanceReport(res.data || null);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load report.'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, month, year, departmentId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const payrollTotals = payrollReport?.totals || {};
  const byDepartment = payrollReport?.byDepartment || [];
  const attendanceSummary = attendanceReport?.summary || {};
  const attendanceRows = attendanceReport?.rows || [];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Reports</h1>
          <p className="text-xs text-[#64748B]">
            Dynamic payroll payout analytics and monthly staff attendance reports
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240]"
          >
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

          {activeTab === 'attendance' && (
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240]"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-[#E6E8EC] bg-white p-1 shadow-xs sm:w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('payroll')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'payroll'
              ? 'bg-[#0A2240] text-[#E8CA7A]'
              : 'text-[#334155] hover:bg-[#FBF6EA] hover:text-[#0A2240]'
          }`}
        >
          Payroll Summary Report
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'attendance'
              ? 'bg-[#0A2240] text-[#E8CA7A]'
              : 'text-[#334155] hover:bg-[#FBF6EA] hover:text-[#0A2240]'
          }`}
        >
          Attendance Summary Report
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* TAB 1: PAYROLL SUMMARY */}
      {activeTab === 'payroll' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Employees Processed', value: payrollTotals.totalEmployees ?? 0 },
              { label: 'Total Gross', value: `₹${money(payrollTotals.totalGross)}` },
              { label: 'Total Deductions', value: `₹${money(payrollTotals.totalDeductions)}` },
              { label: 'Total Net Payout', value: `₹${money(payrollTotals.totalNet)}` },
              {
                label: 'Paid / Pending',
                value: `${payrollTotals.paidCount ?? 0} / ${payrollTotals.pendingCount ?? 0}`,
              },
            ].map((card) => (
              <div
                key={card.label}
                className="prestige-card rounded-xl border-l-4 border-l-[#C89B3C] p-4"
              >
                <p className="text-xs text-[#64748B]">{card.label}</p>
                <p className="font-tabular mt-2 text-xl font-bold text-[#0A2240]">
                  {loading ? '—' : card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="prestige-card rounded-xl p-5">
            <h2 className="font-heading mb-1 text-sm font-semibold text-[#0A2240]">
              Department-wise Net Payout
            </h2>
            <p className="mb-4 text-xs text-[#64748B]">
              Net salary distribution across departments for {MONTHS[Number(month) - 1]} {year}
            </p>

            {byDepartment.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-[#E6E8EC] bg-[#FAF9F6] text-xs text-[#64748B]">
                No payroll records generated for this period yet.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byDepartment}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" />
                    <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="totalNet" name="Net Payout" fill="#0A2240" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ATTENDANCE SUMMARY */}
      {activeTab === 'attendance' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Working Days', value: attendanceReport?.workingDays ?? 0 },
              {
                label: 'Avg Attendance %',
                value: `${attendanceSummary.avgAttendancePercentage ?? 0}%`,
              },
              { label: 'Total Present Marks', value: attendanceSummary.totalPresent ?? 0 },
              { label: 'Total Absent Marks', value: attendanceSummary.totalAbsent ?? 0 },
            ].map((card) => (
              <div
                key={card.label}
                className="prestige-card rounded-xl border-l-4 border-l-[#0A2240] p-4"
              >
                <p className="text-xs text-[#64748B]">{card.label}</p>
                <p className="font-tabular mt-2 text-xl font-bold text-[#0A2240]">
                  {loading ? '—' : card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="prestige-card overflow-hidden rounded-xl">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
                <thead className="bg-[#FAF9F6] text-[#0A2240]">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Staff ID</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Employee</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Department</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Present</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Half Day</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">On Leave</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Absent</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F6]">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-[#64748B]">
                        Loading attendance report...
                      </td>
                    </tr>
                  ) : attendanceRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-[#64748B]">
                        No active employees found.
                      </td>
                    </tr>
                  ) : (
                    attendanceRows.map((r) => (
                      <tr key={r.employeeId} className="hover:bg-[#FAF9F6]">
                        <td className="font-tabular px-4 py-3 font-medium text-[#0A2240]">
                          {r.staffId}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#0A2240]">{r.name}</td>
                        <td className="px-4 py-3 text-[#64748B]">{r.department}</td>
                        <td className="font-tabular px-4 py-3 text-[#047857]">{r.present}</td>
                        <td className="font-tabular px-4 py-3 text-[#B45309]">{r.halfDay}</td>
                        <td className="font-tabular px-4 py-3 text-[#334155]">{r.onLeave}</td>
                        <td className="font-tabular px-4 py-3 text-[#B91C1C]">{r.absent}</td>
                        <td className="font-tabular px-4 py-3 font-semibold text-[#0A2240]">
                          {r.attendancePercentage}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
