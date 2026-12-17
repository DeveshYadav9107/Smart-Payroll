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
        <h1 className="text-lg font-semibold text-slate-900">Class Time Table</h1>
        <p className="text-xs text-slate-500">
          {data ? `Class ${data.className} - Section ${data.section}` : 'Weekly period schedule'}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
          Loading timetable...
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DAYS.map((day) => {
            const slots = grouped[day] || [];
            return (
              <div
                key={day}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <h2 className="mb-3 border-b border-slate-100 pb-2 text-xs font-semibold uppercase tracking-wide text-amber-700">
                  {day}
                </h2>
                {slots.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">No periods scheduled</p>
                ) : (
                  <div className="space-y-2">
                    {slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">
                            P{slot.periodNumber}: {slot.subject}
                          </span>
                          <span className="font-mono text-[11px] text-slate-600">
                            {slot.startTime}-{slot.endTime}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {slot.teacherName || 'TBA'}
                          {slot.roomNumber ? ` • Room ${slot.roomNumber}` : ''}
                        </p>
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
