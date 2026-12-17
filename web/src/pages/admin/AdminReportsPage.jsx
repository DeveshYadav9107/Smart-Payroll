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
          <h1 className="text-lg font-bold text-[#0B2545]">Reports</h1>
          <p className="text-xs text-slate-500">
            Dynamic payroll payout analytics and monthly staff attendance reports
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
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
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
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
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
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
      <div className="flex gap-1 rounded-xl border border-[#E5E9F2] bg-white p-1 shadow-xs sm:w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('payroll')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
            activeTab === 'payroll'
              ? 'bg-[#0B2545] text-[#E3C68A]'
              : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
          }`}
        >
          Payroll Summary Report
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
            activeTab === 'attendance'
              ? 'bg-[#0B2545] text-[#E3C68A]'
              : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
          }`}
        >
          Attendance Summary Report
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* TAB 1: PAYROLL SUMMARY */}
      {activeTab === 'payroll' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Employees Processed', value: payrollTotals.totalEmployees ?? 0 },
              { label: 'Total Gross', value: money(payrollTotals.totalGross) },
              { label: 'Total Deductions', value: money(payrollTotals.totalDeductions) },
              { label: 'Total Net Payout', value: money(payrollTotals.totalNet) },
              {
                label: 'Paid / Pending',
                value: `${payrollTotals.paidCount ?? 0} / ${payrollTotals.pendingCount ?? 0}`,
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-4 shadow-xs"
              >
                <p className="text-xs text-slate-500">{card.label}</p>
                <p className="mt-2 text-xl font-bold text-[#0B2545]">
                  {loading ? '—' : card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
            <h2 className="mb-1 text-sm font-semibold text-[#0B2545]">
              Department-wise Net Payout
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Net salary distribution across departments for {MONTHS[Number(month) - 1]} {year}
            </p>

            {byDepartment.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-[#E5E9F2] bg-[#FAF6EC]/40 text-xs text-slate-500">
                No payroll records generated for this period yet.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byDepartment}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F2" />
                    <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#334155' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#334155' }} />
                    <Tooltip />
                    <Bar dataKey="totalNet" name="Net Payout" fill="#0B2545" radius={[4, 4, 0, 0]} />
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
                className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#0B2545] bg-white p-4 shadow-xs"
              >
                <p className="text-xs text-slate-500">{card.label}</p>
                <p className="mt-2 text-xl font-bold text-[#0B2545]">
                  {loading ? '—' : card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#FAF6EC] text-[#0B2545]">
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
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                        Loading attendance report...
                      </td>
                    </tr>
                  ) : attendanceRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                        No active employees found.
                      </td>
                    </tr>
                  ) : (
                    attendanceRows.map((r) => (
                      <tr key={r.employeeId} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-medium text-slate-800">
                          {r.staffId}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{r.name}</td>
                        <td className="px-4 py-3 text-slate-600">{r.department}</td>
                        <td className="px-4 py-3 text-emerald-700">{r.present}</td>
                        <td className="px-4 py-3 text-amber-700">{r.halfDay}</td>
                        <td className="px-4 py-3 text-slate-700">{r.onLeave}</td>
                        <td className="px-4 py-3 text-rose-700">{r.absent}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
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
