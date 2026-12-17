import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, Clock, MapPin } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function getDayCountdown(examDate) {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const d = new Date(examDate);
  const examUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const diffDays = Math.round((examUtc - todayUtc) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: 'Completed', tone: 'neutral', isUpcoming: false };
  if (diffDays === 0) return { label: 'Today', tone: 'danger', isUpcoming: true };
  if (diffDays === 1) return { label: 'Tomorrow', tone: 'warning', isUpcoming: true };
  return { label: `In ${diffDays} days`, tone: 'gold', isUpcoming: true };
}

function formatExamDate(examDate) {
  const d = new Date(examDate);
  if (Number.isNaN(d.getTime())) return { day: '-', date: '-' };
  return {
    day: d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }),
    date: d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  };
}

export function StudentExamsPage() {
  const [filterMode, setFilterMode] = useState('upcoming'); // 'upcoming' | 'all'
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .getExams()
      .then((res) => {
        if (active) setSchedules(res.data?.schedules || []);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to fetch exam datesheet.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleSchedules = useMemo(() => {
    const withStatus = schedules.map((s) => ({
      ...s,
      countdown: getDayCountdown(s.examDate),
    }));
    if (filterMode === 'upcoming') {
      return withStatus.filter((s) => s.countdown.isUpcoming);
    }
    return withStatus;
  }, [schedules, filterMode]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">Exams (Datesheet)</h1>
          <p className="text-xs text-slate-500">
            Official examination datesheet, timings, and room allocations for your class
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl border border-[#E5E9F2] bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setFilterMode('upcoming')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                filterMode === 'upcoming'
                  ? 'bg-[#0B2545] text-[#E3C68A]'
                  : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
              }`}
            >
              Upcoming
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                filterMode === 'all'
                  ? 'bg-[#0B2545] text-[#E3C68A]'
                  : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
              }`}
            >
              All Datesheet ({schedules.length})
            </button>
          </div>

          <Link
            to="/student/results"
            className="rounded-lg border border-[#C5A059] bg-[#FAF6EC] px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-[#F2E6CA]"
          >
            View Results →
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-8 text-center text-xs text-slate-500">
          Loading exam datesheet...
        </div>
      ) : visibleSchedules.length === 0 ? (
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-8 text-center text-xs text-slate-500">
          {filterMode === 'upcoming'
            ? 'No upcoming exams scheduled right now. Switch to "All Datesheet" to view past schedules.'
            : 'No exam datesheet entries published yet.'}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSchedules.map((s) => {
            const { day, date } = formatExamDate(s.examDate);
            return (
              <div
                key={s.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E5E9F2] border-t-4 border-t-[#C5A059] bg-white p-4 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF6EC] px-2.5 py-1 text-[11px] font-bold text-[#85662D]">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {day}, {date}
                    </span>
                    <StatusBadge label={s.countdown.label} tone={s.countdown.tone} />
                  </div>

                  <h2 className="mt-3 text-sm font-bold text-[#0B2545]">{s.subject}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-600">
                    <BookOpen className="h-3.5 w-3.5 text-[#C5A059]" />
                    {s.examName}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#0B2545]">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {s.startTime} – {s.endTime}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    Room: {s.roomNumber || 'TBA'} • Max: {s.maxMarks}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
