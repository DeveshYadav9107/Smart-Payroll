import { useCallback, useEffect, useState } from 'react';
import { CalendarX, CheckCircle, Clock, WarningCircle } from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

const SCHOOL_DAYS = [
  { key: 'MONDAY', short: 'Mon' },
  { key: 'TUESDAY', short: 'Tue' },
  { key: 'WEDNESDAY', short: 'Wed' },
  { key: 'THURSDAY', short: 'Thu' },
  { key: 'FRIDAY', short: 'Fri' },
  { key: 'SATURDAY', short: 'Sat' },
];

export function StaffTimetablePage() {
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [viewMode, setViewMode] = useState('day');
  const [selectedDayTab, setSelectedDayTab] = useState('MONDAY');
  const [absentNote, setAbsentNote] = useState('Teacher Absent');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadTimetable = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.getTimetable({ date: selectedDate });
      const payload = res.data || null;
      setData(payload);
      if (payload?.dayOfWeek && SCHOOL_DAYS.some((d) => d.key === payload.dayOfWeek)) {
        setSelectedDayTab(payload.dayOfWeek);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load timetable.'));
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  const handleTogglePeriod = async (slot) => {
    setSavingId(slot.id);
    setError('');
    setNotice('');
    try {
      const nextStatus = slot.isTeacherAbsent ? 'NORMAL' : 'TEACHER_ABSENT';
      await staffApi.setTimetableOverride({
        timetableId: slot.id,
        date: selectedDate,
        status: nextStatus,
        note: nextStatus === 'TEACHER_ABSENT' ? absentNote : null,
      });
      setNotice(
        nextStatus === 'TEACHER_ABSENT'
          ? `Marked absent for P${slot.periodNumber} (${slot.className}-${slot.section}).`
          : `Class P${slot.periodNumber} restored.`
      );
      await loadTimetable();
    } catch (err) {
      setError(extractApiError(err, 'Unable to update class availability.'));
    } finally {
      setSavingId('');
    }
  };

  const handleMarkDayAbsent = async () => {
    setSavingId('DAY');
    setError('');
    setNotice('');
    try {
      const res = await staffApi.markDayAbsent({ date: selectedDate, note: absentNote });
      setNotice(res.message || 'Marked absent for all periods on selected date.');
      await loadTimetable();
    } catch (err) {
      setError(extractApiError(err, 'Unable to mark full day absent.'));
    } finally {
      setSavingId('');
    }
  };

  const handleClearDayAbsent = async () => {
    setSavingId('CLEAR_DAY');
    setError('');
    setNotice('');
    try {
      const res = await staffApi.clearDayAbsent({ date: selectedDate });
      setNotice(res.message || 'Availability restored.');
      await loadTimetable();
    } catch (err) {
      setError(extractApiError(err, 'Unable to restore day availability.'));
    } finally {
      setSavingId('');
    }
  };

  const daySlots = data?.selectedDateSchedule || [];
  const weekSlots = data?.weeklySchedule?.[selectedDayTab] || [];

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">
          My Timetable &amp; Class Availability
        </h1>
        <p className="text-xs text-[#64748B]">
          View assigned teaching periods and notify students if you are absent on a specific date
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

      <div className="prestige-card space-y-3 rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`rounded-md px-3 py-1 ${
                viewMode === 'day' ? 'bg-[#0A2240] text-[#E8CA7A]' : 'text-[#0A2240]'
              }`}
            >
              Selected Date
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`rounded-md px-3 py-1 ${
                viewMode === 'week' ? 'bg-[#0A2240] text-[#E8CA7A]' : 'text-[#0A2240]'
              }`}
            >
              Weekly (Mon–Sat)
            </button>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#0A2240]"
          />
        </div>

        {viewMode === 'day' && (
          <div className="space-y-2 rounded-xl border border-[#E6D5A9] bg-[#FBF6EA]/60 p-3">
            <label className="block text-[11px] font-semibold text-[#0A2240]">
              Student Notice Note (shown if you mark absent)
            </label>
            <input
              type="text"
              value={absentNote}
              onChange={(e) => setAbsentNote(e.target.value)}
              placeholder="e.g. Teacher Absent — Self Study"
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs focus:border-[#C89B3C] focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={savingId !== '' || daySlots.length === 0}
                onClick={handleMarkDayAbsent}
                className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-[11px] font-semibold text-[#B91C1C] disabled:opacity-50"
              >
                <CalendarX className="h-3.5 w-3.5" />
                <span>Mark Full Day Absent</span>
              </button>
              <button
                type="button"
                disabled={savingId !== '' || daySlots.length === 0}
                onClick={handleClearDayAbsent}
                className="inline-flex items-center gap-1 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-[11px] font-semibold text-[#047857] disabled:opacity-50"
              >
                <CheckCircle className="h-3.5 w-3.5" />
                <span>Restore Day</span>
              </button>
            </div>
          </div>
        )}

        {viewMode === 'week' && (
          <div className="flex flex-wrap gap-1.5">
            {SCHOOL_DAYS.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setSelectedDayTab(d.key)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  selectedDayTab === d.key
                    ? 'bg-[#0A2240] text-[#E8CA7A]'
                    : 'bg-[#FAF9F6] text-[#0A2240]'
                }`}
              >
                {d.short}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <p className="py-8 text-center text-xs text-[#64748B]">Loading schedule...</p>
        ) : viewMode === 'day' ? (
          daySlots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E6E8EC] py-8 text-center text-xs text-[#64748B]">
              <Clock className="mx-auto mb-1.5 h-6 w-6 text-[#94A3B8]" />
              No classes scheduled on {data?.dayOfWeek || 'selected day'}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {daySlots.map((slot) => (
                <div
                  key={slot.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                    slot.isTeacherAbsent
                      ? 'border-[#FECACA] bg-[#FEF2F2]/70'
                      : 'border-[#E6E8EC] bg-[#FAF9F6]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-tabular rounded-md bg-[#0A2240] px-2 py-0.5 text-[10px] font-bold text-[#E8CA7A]">
                        P{slot.periodNumber}
                      </span>
                      <p className="text-xs font-bold text-[#0A2240]">
                        Class {slot.className}-{slot.section} • {slot.subject}
                      </p>
                      {slot.isTeacherAbsent && (
                        <StatusBadge label="Absent Notice Active" tone="danger" />
                      )}
                    </div>
                    <p className="font-tabular mt-1 text-[11px] text-[#64748B]">
                      {slot.startTime}–{slot.endTime}
                      {slot.roomNumber ? ` • Room ${slot.roomNumber}` : ''}
                    </p>
                    {slot.isTeacherAbsent && slot.overrideNote && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-[#B91C1C]">
                        <WarningCircle className="h-3.5 w-3.5" />
                        <span>{slot.overrideNote}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={savingId !== ''}
                    onClick={() => handleTogglePeriod(slot)}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                      slot.isTeacherAbsent
                        ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                        : 'border border-[#FECACA] bg-white text-[#B91C1C]'
                    }`}
                  >
                    {savingId === slot.id
                      ? 'Saving...'
                      : slot.isTeacherAbsent
                        ? 'Restore Class'
                        : 'Mark Absent'}
                  </button>
                </div>
              ))}
            </div>
          )
        ) : weekSlots.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#64748B]">
            No periods assigned on {selectedDayTab}.
          </p>
        ) : (
          <div className="space-y-2">
            {weekSlots.map((slot) => (
              <div
                key={slot.id}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs ${
                  slot.isTeacherAbsent
                    ? 'border-[#FECACA] bg-[#FEF2F2]/60'
                    : 'border-[#E6E8EC] bg-[#FAF9F6]'
                }`}
              >
                <div>
                  <p className="font-bold text-[#0A2240]">
                    P{slot.periodNumber}: Class {slot.className}-{slot.section} ({slot.subject})
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {slot.roomNumber ? `Room ${slot.roomNumber}` : 'Classroom'}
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
    </section>
  );
}
