import { useCallback, useEffect, useState } from 'react';
import { FloppyDisk } from '@phosphor-icons/react';
import { adminApi } from '../../../api/adminApi.js';
import { extractApiError } from '../../../api/authApi.js';

const STATUSES = ['PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE'];

export function StudentAttendanceTab() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [className, setClassName] = useState('');
  const [section, setSection] = useState('');
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadRoster = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const [stuRes, attRes] = await Promise.all([
        adminApi.listStudents({
          page: 1,
          limit: 100,
          isActive: 'true',
          ...(className.trim() ? { className: className.trim() } : {}),
          ...(section.trim() ? { section: section.trim() } : {}),
        }),
        adminApi.listStudentAttendance({
          date,
          ...(className.trim() ? { className: className.trim() } : {}),
          ...(section.trim() ? { section: section.trim() } : {}),
        }),
      ]);

      const stuList = stuRes.data?.students || [];
      const existingMap = new Map(
        (attRes.data?.records || []).map((r) => [r.studentId, r])
      );

      const initialMarks = {};
      for (const s of stuList) {
        const existing = existingMap.get(s.id);
        initialMarks[s.id] = {
          status: existing?.status || 'PRESENT',
          remarks: existing?.remarks || '',
        };
      }

      setStudents(stuList);
      setMarks(initialMarks);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load student roster.'));
    } finally {
      setLoading(false);
    }
  }, [date, className, section]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const handleSave = async () => {
    if (students.length === 0) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        date,
        records: students.map((s) => ({
          studentId: s.id,
          status: marks[s.id]?.status || 'PRESENT',
          remarks: marks[s.id]?.remarks || '',
        })),
      };
      const res = await adminApi.bulkMarkStudentAttendance(payload);
      setNotice(res.message || 'Attendance saved.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to save attendance.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E9F2] bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Class (e.g. 10)"
            className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={section}
            onChange={(e) => setSection(e.target.value)}
            placeholder="Section (e.g. A)"
            className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <button
          type="button"
          disabled={saving || students.length === 0}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
        >
          <FloppyDisk size={14} weight="regular" />
          <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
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

      <div className="prestige-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FBF6EA] text-[#0A2240]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Roll #</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Student</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Class</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Loading roster...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No active students match the selected class/section.
                  </td>
                </tr>
              ) : (
                students.map((s) => {
                  const rowMark = marks[s.id] || { status: 'PRESENT', remarks: '' };
                  return (
                    <tr key={s.id} className="transition-colors hover:bg-[#FAF9F6]">
                      <td className="px-4 py-2.5 font-tabular font-medium text-[#0A2240]">
                        {s.rollNumber}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {s.firstName} {s.lastName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {s.className} - {s.section}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {STATUSES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setMarks((prev) => ({
                                  ...prev,
                                  [s.id]: { ...rowMark, status: st },
                                }))
                              }
                              className={`rounded-md border px-2 py-1 text-[11px] font-medium ${
                                rowMark.status === st
                                  ? 'border-[#0B2545] bg-[#0B2545] text-[#E3C68A]'
                                  : 'border-[#E5E9F2] bg-white text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="text"
                          value={rowMark.remarks}
                          onChange={(e) =>
                            setMarks((prev) => ({
                              ...prev,
                              [s.id]: { ...rowMark, remarks: e.target.value },
                            }))
                          }
                          placeholder="Optional note"
                          className="w-full rounded border border-slate-300 px-2.5 py-1 text-xs"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
