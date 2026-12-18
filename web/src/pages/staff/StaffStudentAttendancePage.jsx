import { useCallback, useEffect, useState } from 'react';
import { CheckSquare, FloppyDisk, WarningCircle } from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';

const ATTENDANCE_OPTIONS = [
  { key: 'PRESENT', short: 'P', activeClass: 'bg-[#047857] text-white border-[#047857]' },
  { key: 'ABSENT', short: 'A', activeClass: 'bg-[#B91C1C] text-white border-[#B91C1C]' },
  { key: 'HALF_DAY', short: 'HD', activeClass: 'bg-[#B45309] text-white border-[#B45309]' },
  { key: 'ON_LEAVE', short: 'L', activeClass: 'bg-[#1D4ED8] text-white border-[#1D4ED8]' },
];

export function StaffStudentAttendancePage() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [eligibleInfo, setEligibleInfo] = useState(null);
  const [selectedClassKey, setSelectedClassKey] = useState('');
  const [students, setStudents] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadEligible = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.getStudentAttendanceEligible({ date });
      const info = res.data || { eligibleClasses: [], weeklyFirstPeriods: [] };
      setEligibleInfo(info);
      const first = info.eligibleClasses?.[0];
      if (first) {
        setSelectedClassKey(`${first.className}::${first.section}`);
      } else {
        setSelectedClassKey('');
        setStudents([]);
        setDrafts({});
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to check Period 1 eligibility.'));
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadEligible();
  }, [loadEligible]);

  const loadRoster = useCallback(async () => {
    if (!selectedClassKey) return;
    const [className, section] = selectedClassKey.split('::');
    if (!className || !section) return;
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.getStudentAttendance({ className, section, date });
      const list = res.data?.students || [];
      setStudents(list);
      const map = {};
      list.forEach((stu) => {
        map[stu.id] = { status: stu.status || 'PRESENT', remarks: stu.remarks || '' };
      });
      setDrafts(map);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load student roster.'));
    } finally {
      setLoading(false);
    }
  }, [selectedClassKey, date]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const handleSave = async () => {
    if (!selectedClassKey || students.length === 0) return;
    const [className, section] = selectedClassKey.split('::');
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const records = students.map((stu) => ({
        studentId: stu.id,
        status: drafts[stu.id]?.status || 'PRESENT',
        remarks: drafts[stu.id]?.remarks || '',
      }));
      const res = await staffApi.bulkMarkStudentAttendance({
        date,
        className,
        section,
        records,
      });
      setNotice(res.message || `Saved attendance for ${records.length} students.`);
      await loadRoster();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save attendance.'));
    } finally {
      setSaving(false);
    }
  };

  const markAllPresent = () => {
    const next = {};
    students.forEach((stu) => {
      next[stu.id] = { status: 'PRESENT', remarks: drafts[stu.id]?.remarks || '' };
    });
    setDrafts(next);
  };

  const eligibleClasses = eligibleInfo?.eligibleClasses || [];
  const weeklyFirstPeriods = eligibleInfo?.weeklyFirstPeriods || [];

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">
          First-Period Class Attendance
        </h1>
        <p className="text-xs text-[#64748B]">
          Only the Period 1 subject teacher for a class on the selected weekday can submit attendance
        </p>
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

      <div className="prestige-card space-y-4 rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#0A2240]"
            />
            {eligibleClasses.length > 0 && (
              <select
                value={selectedClassKey}
                onChange={(e) => setSelectedClassKey(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A2240]"
              >
                {eligibleClasses.map((c) => {
                  const k = `${c.className}::${c.section}`;
                  return (
                    <option key={k} value={k}>
                      Class {c.className}-{c.section} ({c.subject})
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {students.length > 0 && (
            <button
              type="button"
              onClick={markAllPresent}
              className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857]"
            >
              Mark All Present
            </button>
          )}
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs text-[#64748B]">Checking Period 1 schedule...</p>
        ) : eligibleClasses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E6D5A9] bg-[#FBF6EA]/60 p-5 text-center">
            <WarningCircle className="mx-auto h-7 w-7 text-[#B45309]" weight="duotone" />
            <p className="mt-2 text-xs font-semibold text-[#0A2240]">
              You do not have a Period 1 class on {eligibleInfo?.dayOfWeek || 'this date'}.
            </p>
            {weeklyFirstPeriods.length > 0 ? (
              <p className="mt-1 text-[11px] text-[#64748B]">
                Your Period 1 assignments:{' '}
                {weeklyFirstPeriods
                  .map((p) => `${p.dayOfWeek.slice(0, 3)} (${p.className}-${p.section})`)
                  .join(', ')}
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-[#64748B]">
                Ask Admin to assign your Period 1 slot in the Student Timetable setup.
              </p>
            )}
          </div>
        ) : students.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#64748B]">
            No active students found in this class.
          </p>
        ) : (
          <>
            <div className="space-y-2">
              {students.map((stu) => {
                const current = drafts[stu.id]?.status || 'PRESENT';
                return (
                  <div
                    key={stu.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#0A2240]">
                        {stu.firstName} {stu.lastName}
                      </p>
                      <p className="font-tabular text-[10px] text-[#64748B]">
                        Roll {stu.rollNumber} • {stu.studentCode}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      {ATTENDANCE_OPTIONS.map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() =>
                            setDrafts((prev) => ({
                              ...prev,
                              [stu.id]: { ...prev[stu.id], status: opt.key },
                            }))
                          }
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                            current === opt.key
                              ? opt.activeClass
                              : 'border-[#E6E8EC] bg-white text-[#64748B]'
                          }`}
                        >
                          {opt.short}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A2240] px-4 py-2 text-xs font-semibold text-[#E8CA7A] disabled:opacity-60"
              >
                <FloppyDisk className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save Class Attendance'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
