import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Play, Plus } from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { employeeApi } from '../../api/employeeApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';

const ATTENDANCE_STATUSES = ['PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE', 'HOLIDAY'];

function formatDate(v) {
  if (!v) return '—';
  return new Date(v).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatTime(v) {
  if (!v) return '—';
  return new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function statusTone(status) {
  if (status === 'PRESENT' || status === 'APPROVED') return 'success';
  if (status === 'HALF_DAY' || status === 'ON_LEAVE' || status === 'PENDING') return 'warning';
  if (status === 'ABSENT' || status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function AdminAttendancePage() {
  const [activeTab, setActiveTab] = useState('logs');
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Tab 1: Daily Logs
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().slice(0, 10));
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [logs, setLogs] = useState([]);

  // Tab 2: Corrections
  const [corrFilter, setCorrFilter] = useState('PENDING');
  const [corrections, setCorrections] = useState([]);

  // Tab 3: Leaves
  const [leaveFilter, setLeaveFilter] = useState('PENDING');
  const [leaves, setLeaves] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [runningJob, setRunningJob] = useState(false);

  // Mark Attendance Modal
  const [markOpen, setMarkOpen] = useState(false);
  const [markForm, setMarkForm] = useState({
    employeeId: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'PRESENT',
    punchInTime: '',
    punchOutTime: '',
    remarks: '',
  });
  const [markSaving, setMarkSaving] = useState(false);
  const [markError, setMarkError] = useState('');

  // Review Modal (for Correction or Leave)
  const [reviewModal, setReviewModal] = useState(null); // { kind: 'correction' | 'leave', item }
  const [reviewStatus, setReviewStatus] = useState('APPROVED');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const loadMetadata = useCallback(async () => {
    try {
      const [deptRes, empRes] = await Promise.all([
        adminApi.listDepartments(),
        employeeApi.listEmployees({ page: 1, limit: 100, isActive: 'true' }),
      ]);
      setDepartments(deptRes.data?.departments || []);
      const emps = empRes.data?.employees || [];
      setEmployees(emps);
      setMarkForm((prev) => ({
        ...prev,
        employeeId: prev.employeeId || emps[0]?.id || '',
      }));
    } catch (_err) {
      // Handled gracefully
    }
  }, []);

  const loadTabData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'logs') {
        const res = await adminApi.listAttendance({
          ...(dateFilter ? { date: dateFilter } : {}),
          ...(deptFilter ? { departmentId: deptFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        });
        setLogs(res.data?.records || []);
      } else if (activeTab === 'corrections') {
        const res = await adminApi.listAttendanceCorrections(
          corrFilter ? { status: corrFilter } : {}
        );
        setCorrections(res.data?.corrections || []);
      } else if (activeTab === 'leaves') {
        const res = await adminApi.listLeaves(
          leaveFilter ? { status: leaveFilter } : {}
        );
        setLeaves(res.data?.leaves || []);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch attendance data.'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, dateFilter, deptFilter, statusFilter, corrFilter, leaveFilter]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const handleRunScheduler = async () => {
    setError('');
    setNotice('');
    setRunningJob(true);
    try {
      const res = await adminApi.runAttendanceScheduler(dateFilter || null);
      const summary = res.data?.summary;
      setNotice(
        `Auto-attendance ran for ${summary?.date}: created ${summary?.createdCount} entries (${summary?.breakdown?.holidayMarked || 0} holiday, ${summary?.breakdown?.leaveMarked || 0} leave, ${summary?.breakdown?.absentMarked || 0} absent).`
      );
      if (activeTab === 'logs') await loadTabData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to run daily attendance scheduler.'));
    } finally {
      setRunningJob(false);
    }
  };

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    setMarkError('');
    setMarkSaving(true);
    setNotice('');
    try {
      const punchInTime = markForm.punchInTime
        ? new Date(`${markForm.date}T${markForm.punchInTime}:00`).toISOString()
        : null;
      const punchOutTime = markForm.punchOutTime
        ? new Date(`${markForm.date}T${markForm.punchOutTime}:00`).toISOString()
        : null;

      await adminApi.markAttendance({
        employeeId: markForm.employeeId,
        date: markForm.date,
        status: markForm.status,
        punchInTime,
        punchOutTime,
        remarks: markForm.remarks,
      });
      setMarkOpen(false);
      setNotice('Attendance saved.');
      await loadTabData();
    } catch (err) {
      setMarkError(extractApiError(err, 'Failed to save attendance.'));
    } finally {
      setMarkSaving(false);
    }
  };

  const openReviewModal = (kind, item, defaultStatus) => {
    setReviewModal({ kind, item });
    setReviewStatus(defaultStatus);
    setAdminRemarks('');
    setReviewError('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    setReviewSaving(true);
    setReviewError('');
    setNotice('');
    try {
      if (reviewModal.kind === 'correction') {
        await adminApi.reviewAttendanceCorrection(reviewModal.item.id, {
          status: reviewStatus,
          adminRemarks,
        });
        setNotice(`Correction request ${reviewStatus.toLowerCase()}.`);
      } else {
        await adminApi.reviewLeave(reviewModal.item.id, {
          status: reviewStatus,
          adminRemarks,
        });
        setNotice(`Leave request ${reviewStatus.toLowerCase()}.`);
      }
      setReviewModal(null);
      await loadTabData();
    } catch (err) {
      setReviewError(extractApiError(err, 'Failed to submit review.'));
    } finally {
      setReviewSaving(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">
            Attendance &amp; Leave Approvals
          </h1>
          <p className="text-xs text-[#64748B]">
            Monitor staff attendance logs, run reconciliation, and review corrections &amp; leaves
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={runningJob}
            onClick={handleRunScheduler}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-3.5 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA] disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5 text-[#8C6A22]" weight="fill" />
            <span>{runningJob ? 'Running...' : 'Run Daily Auto-Attendance'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMarkError('');
              setMarkOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
          >
            <Plus className="h-4 w-4" />
            <span>Mark Attendance</span>
          </button>
        </div>
      </div>

      {/* 3-Tab Switcher */}
      <div className="flex gap-1 rounded-xl border border-[#E5E9F2] bg-white p-1 shadow-xs sm:w-fit">
        {[
          { key: 'logs', label: 'Daily Logs' },
          { key: 'corrections', label: 'Correction Requests' },
          { key: 'leaves', label: 'Staff Leave Requests' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === tab.key
                ? 'bg-[#0B2545] text-[#E3C68A]'
                : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
            }`}
          >
            {tab.label}
          </button>
        ))}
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

      {/* TAB 1: DAILY LOGS */}
      {activeTab === 'logs' && (
        <div className="space-y-4">
          <div className="grid gap-2.5 rounded-xl border border-[#E5E9F2] bg-white p-3.5 shadow-xs sm:grid-cols-3">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="">All Statuses</option>
              {ATTENDANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#FAF6EC] text-[#0B2545]">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Staff ID</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Employee</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Department</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Date</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Punch In / Out</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Hours</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                        Loading attendance logs...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                        No attendance records found for this filter.
                      </td>
                    </tr>
                  ) : (
                    logs.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-medium text-slate-800">
                          {row.employee?.staffId}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {row.employee?.firstName} {row.employee?.lastName}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {row.employee?.department?.name || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{formatDate(row.date)}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatTime(row.punchInTime)} — {formatTime(row.punchOutTime)}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {row.workHours !== null && row.workHours !== undefined
                            ? `${row.workHours}h`
                            : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge label={row.status} tone={statusTone(row.status)} />
                        </td>
                        <td className="px-4 py-3 text-slate-500">{row.remarks || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CORRECTION REQUESTS */}
      {activeTab === 'corrections' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <select
              value={corrFilter}
              onChange={(e) => setCorrFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="PENDING">Pending Only</option>
              <option value="">All Requests</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#FAF6EC] text-[#0B2545]">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Employee</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Date</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Requested In / Out</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Reason</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                        Loading correction requests...
                      </td>
                    </tr>
                  ) : corrections.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                        No correction requests found.
                      </td>
                    </tr>
                  ) : (
                    corrections.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {c.employee?.firstName} {c.employee?.lastName}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {c.employee?.staffId}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatDate(c.attendanceDate)}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatTime(c.requestedPunchIn)} — {formatTime(c.requestedPunchOut)}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{c.reason}</td>
                        <td className="px-4 py-3">
                          <StatusBadge label={c.status} tone={statusTone(c.status)} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          {c.status === 'PENDING' ? (
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => openReviewModal('correction', c, 'APPROVED')}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => openReviewModal('correction', c, 'REJECTED')}
                                className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-500">{c.adminRemarks || 'Reviewed'}</span>
                          )}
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

      {/* TAB 3: STAFF LEAVE REQUESTS */}
      {activeTab === 'leaves' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <select
              value={leaveFilter}
              onChange={(e) => setLeaveFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="PENDING">Pending Only</option>
              <option value="">All Requests</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#FAF6EC] text-[#0B2545]">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Employee</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Type</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Dates (Days)</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Reason</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                        Loading leave requests...
                      </td>
                    </tr>
                  ) : leaves.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                        No leave requests found.
                      </td>
                    </tr>
                  ) : (
                    leaves.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {l.employee?.firstName} {l.employee?.lastName}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {l.employee?.staffId}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800">{l.leaveType}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatDate(l.fromDate)} — {formatDate(l.toDate)} ({l.totalDays}d)
                        </td>
                        <td className="px-4 py-3 text-slate-600">{l.reason}</td>
                        <td className="px-4 py-3">
                          <StatusBadge label={l.status} tone={statusTone(l.status)} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          {l.status === 'PENDING' ? (
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => openReviewModal('leave', l, 'APPROVED')}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => openReviewModal('leave', l, 'REJECTED')}
                                className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-500">{l.adminRemarks || 'Reviewed'}</span>
                          )}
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

      {/* Mark Attendance Modal */}
      <ModalShell
        isOpen={markOpen}
        onClose={() => setMarkOpen(false)}
        title="Mark Employee Attendance"
      >
        <form onSubmit={handleMarkAttendance} className="space-y-4">
          {markError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {markError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Employee *</label>
            <select
              required
              value={markForm.employeeId}
              onChange={(e) => setMarkForm((p) => ({ ...p, employeeId: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select Employee</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.firstName} {e.lastName} ({e.staffId})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date *</label>
              <input
                type="date"
                required
                value={markForm.date}
                onChange={(e) => setMarkForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status *</label>
              <select
                value={markForm.status}
                onChange={(e) => setMarkForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {ATTENDANCE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Punch In (Optional)
              </label>
              <input
                type="time"
                value={markForm.punchInTime}
                onChange={(e) => setMarkForm((p) => ({ ...p, punchInTime: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Punch Out (Optional)
              </label>
              <input
                type="time"
                value={markForm.punchOutTime}
                onChange={(e) => setMarkForm((p) => ({ ...p, punchOutTime: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Remarks</label>
            <input
              type="text"
              value={markForm.remarks}
              onChange={(e) => setMarkForm((p) => ({ ...p, remarks: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setMarkOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={markSaving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {markSaving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Review Modal */}
      <ModalShell
        isOpen={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={
          reviewModal?.kind === 'correction'
            ? 'Review Attendance Correction'
            : 'Review Leave Application'
        }
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          {reviewError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {reviewError}
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <CalendarCheck className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
            <span>
              Decision: <strong className="text-[#0A2240]">{reviewStatus}</strong>
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Admin Remarks (Optional)
            </label>
            <textarea
              rows={3}
              value={adminRemarks}
              onChange={(e) => setAdminRemarks(e.target.value)}
              placeholder="Enter remarks for employee..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setReviewModal(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={reviewSaving}
              className={`rounded-lg px-4 py-2 text-xs font-medium text-white disabled:opacity-60 ${
                reviewStatus === 'APPROVED'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {reviewSaving ? 'Submitting...' : `Confirm ${reviewStatus}`}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
