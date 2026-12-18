import { useEffect, useState } from 'react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export function StudentTimetablePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .getTimetable()
      .then((res) => {
        if (active) setData(res.data || null);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to fetch timetable.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const grouped = data?.grouped || {};

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">Class Time Table</h1>
        <p className="text-xs text-[#64748B]">
          {data ? `Class ${data.className} - Section ${data.section}` : 'Weekly period schedule'}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="prestige-card rounded-xl p-6 text-center text-xs text-[#64748B]">
          Loading timetable...
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DAYS.map((day) => {
            const slots = grouped[day] || [];
            return (
              <div
                key={day}
                className="prestige-card rounded-xl p-4"
              >
                <h2 className="font-heading mb-3 border-b border-[#F1F3F6] pb-2 text-xs font-bold uppercase tracking-wide text-[#0A2240]">
                  {day}
                </h2>
                {slots.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#64748B]">No periods scheduled</p>
                ) : (
                  <div className="space-y-2">
                    {slots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`rounded-lg border p-2.5 text-xs ${
                          slot.isTeacherAbsent
                            ? 'border-[#FECACA] bg-[#FEF2F2]/80'
                            : 'border-[#E6D5A9]/70 bg-[#FBF6EA]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#0A2240]">
                              P{slot.periodNumber}: {slot.subject}
                            </span>
                            {slot.isTeacherAbsent && (
                              <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                                Teacher Absent
                              </span>
                            )}
                          </div>
                          <span className="font-tabular shrink-0 text-[11px] text-[#8C6A22]">
                            {slot.startTime}-{slot.endTime}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {slot.teacherName || 'TBA'}
                          {slot.roomNumber ? ` • Room ${slot.roomNumber}` : ''}
                        </p>
                        {slot.isTeacherAbsent && slot.overrideNote && (
                          <p className="mt-0.5 text-[10px] font-medium text-[#B91C1C]">
                            {slot.overrideNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
