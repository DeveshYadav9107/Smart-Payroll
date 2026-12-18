import { useCallback, useEffect, useState } from 'react';
import { Clock, Plus, SignIn, SignOut } from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';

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

export function StaffAttendancePage() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getUTCMonth() + 1));
  const [year, setYear] = useState(String(now.getUTCFullYear()));

  const [todayRecord, setTodayRecord] = useState(null);
  const [history, setHistory] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Correction Modal
  const [corrOpen, setCorrOpen] = useState(false);
  const [corrForm, setCorrForm] = useState({
    attendanceDate: new Date().toISOString().slice(0, 10),
    punchInTime: '',
    punchOutTime: '',
    reason: '',
  });
  const [corrSaving, setCorrSaving] = useState(false);
  const [corrError, setCorrError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [todayRes, historyRes, corrRes] = await Promise.all([
        staffApi.getTodayAttendance(),
        staffApi.getAttendanceHistory({ month: Number(month), year: Number(year) }),
        staffApi.listCorrections(),
      ]);
      setTodayRecord(todayRes.data?.attendance || null);
      setHistory(historyRes.data?.records || []);
      setCorrections(corrRes.data?.corrections || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load attendance data.'));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handlePunch = async (type) => {
    setError('');
    setNotice('');
    setPunching(true);
    try {
      if (type === 'in') {
        await staffApi.punchIn({});
        setNotice('Punched in successfully.');
      } else {
        await staffApi.punchOut({});
        setNotice('Punched out successfully.');
      }
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to record punch.'));
    } finally {
      setPunching(false);
    }
  };

  const handleSubmitCorrection = async (e) => {
    e.preventDefault();
    setCorrError('');
    setCorrSaving(true);
    try {
      const requestedPunchIn = corrForm.punchInTime
        ? new Date(`${corrForm.attendanceDate}T${corrForm.punchInTime}:00`).toISOString()
        : null;
      const requestedPunchOut = corrForm.punchOutTime
        ? new Date(`${corrForm.attendanceDate}T${corrForm.punchOutTime}:00`).toISOString()
        : null;

      await staffApi.submitCorrection({
        attendanceDate: corrForm.attendanceDate,
        requestedPunchIn,
        requestedPunchOut,
        reason: corrForm.reason,
      });
      setCorrOpen(false);
      setCorrForm((p) => ({ ...p, punchInTime: '', punchOutTime: '', reason: '' }));
      setNotice('Correction request submitted.');
      await loadAll();
    } catch (err) {
      setCorrError(extractApiError(err, 'Failed to submit correction.'));
    } finally {
      setCorrSaving(false);
    }
  };

  const punchedIn = Boolean(todayRecord?.punchInTime);
  const punchedOut = Boolean(todayRecord?.punchOutTime);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Attendance &amp; Punch</h1>
          <p className="text-xs text-[#64748B]">
            Daily punch clock, monthly attendance log, and correction requests
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCorrError('');
            setCorrOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-3.5 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
        >
          <Plus className="h-4 w-4" />
          <span>Request Correction</span>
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

      {/* Punch Action Card */}
      <div className="prestige-card flex flex-wrap items-center justify-between gap-4 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
            <Clock className="h-5 w-5" weight="duotone" />
          </div>
          <div>
            <p className="font-heading text-sm font-semibold text-[#0A2240]">Today&apos;s Status</p>
            <p className="mt-0.5 text-xs text-[#334155]">
              Punch In: <strong className="font-tabular">{formatTime(todayRecord?.punchInTime)}</strong> • Punch Out:{' '}
              <strong className="font-tabular">{formatTime(todayRecord?.punchOutTime)}</strong> • Work Hours:{' '}
              <strong className="font-tabular">
                {todayRecord?.workHours !== null && todayRecord?.workHours !== undefined
                  ? `${todayRecord.workHours} hrs`
                  : '—'}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {todayRecord?.status && (
            <StatusBadge label={todayRecord.status} tone={statusTone(todayRecord.status)} />
          )}
          {!punchedIn && (
            <button
              type="button"
              disabled={punching}
              onClick={() => handlePunch('in')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
            >
              <SignIn className="h-3.5 w-3.5" />
              <span>Punch In</span>
            </button>
          )}
          {punchedIn && !punchedOut && (
            <button
              type="button"
              disabled={punching}
              onClick={() => handlePunch('out')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C89B3C] px-4 py-2 text-xs font-semibold text-[#0A2240] transition-colors hover:bg-[#E8CA7A] disabled:opacity-60"
            >
              <SignOut className="h-3.5 w-3.5" />
              <span>Punch Out</span>
            </button>
          )}
        </div>
      </div>

      {/* History Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-sm font-semibold text-[#0A2240]">Attendance History</h2>
          <div className="flex gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-1.5 text-xs text-[#0A2240]"
            >
              {Array.from({ length: 12 }, (_, idx) => (
                <option key={idx + 1} value={String(idx + 1)}>
                  {new Date(2026, idx, 1).toLocaleString(undefined, { month: 'long' })}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-1.5 text-xs text-[#0A2240]"
            >
              {[now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1].map(
                (y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        <div className="prestige-card overflow-hidden rounded-xl">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
              <thead className="bg-[#FAF9F6] text-[#0A2240]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Punch In</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Punch Out</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Work Hours</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                      Loading history...
                    </td>
                  </tr>
                ) : history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                      No attendance records for this month.
                    </td>
                  </tr>
                ) : (
                  history.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {formatDate(row.date)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={row.status} tone={statusTone(row.status)} />
                      </td>
                      <td className="px-4 py-3 text-slate-700">{formatTime(row.punchInTime)}</td>
                      <td className="px-4 py-3 text-slate-700">{formatTime(row.punchOutTime)}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {row.workHours !== null && row.workHours !== undefined
                          ? `${row.workHours} hrs`
                          : '—'}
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

      {/* Correction Requests */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[#0B2545]">Correction Requests</h2>
        <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-[#FAF6EC] text-[#0B2545]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Requested In / Out</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Reason</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Admin Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {corrections.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-5 text-center text-slate-500">
                      No correction requests submitted.
                    </td>
                  </tr>
                ) : (
                  corrections.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {formatDate(c.attendanceDate)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {formatTime(c.requestedPunchIn)} — {formatTime(c.requestedPunchOut)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{c.reason}</td>
                      <td className="px-4 py-3">
                        <StatusBadge label={c.status} tone={statusTone(c.status)} />
                      </td>
                      <td className="px-4 py-3 text-slate-500">{c.adminRemarks || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Request Correction Modal */}
      <ModalShell
        isOpen={corrOpen}
        onClose={() => setCorrOpen(false)}
        title="Request Attendance Correction"
      >
        <form onSubmit={handleSubmitCorrection} className="space-y-4">
          {corrError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {corrError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Attendance Date *
            </label>
            <input
              type="date"
              required
              value={corrForm.attendanceDate}
              onChange={(e) =>
                setCorrForm((p) => ({ ...p, attendanceDate: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Requested Punch In
              </label>
              <input
                type="time"
                value={corrForm.punchInTime}
                onChange={(e) =>
                  setCorrForm((p) => ({ ...p, punchInTime: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Requested Punch Out
              </label>
              <input
                type="time"
                value={corrForm.punchOutTime}
                onChange={(e) =>
                  setCorrForm((p) => ({ ...p, punchOutTime: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Reason *</label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={corrForm.reason}
              onChange={(e) => setCorrForm((p) => ({ ...p, reason: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setCorrOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={corrSaving}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
            >
              {corrSaving ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
