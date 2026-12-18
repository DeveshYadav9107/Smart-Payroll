import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Calendar, Clock, MapPin } from '@phosphor-icons/react';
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
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Exams (Datesheet)</h1>
          <p className="text-xs text-[#64748B]">
            Official examination datesheet, timings, and room allocations for your class
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl border border-[#E6E8EC] bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setFilterMode('upcoming')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filterMode === 'upcoming'
                  ? 'bg-[#0A2240] text-[#E8CA7A]'
                  : 'text-[#334155] hover:bg-[#FBF6EA] hover:text-[#0A2240]'
              }`}
            >
              Upcoming
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filterMode === 'all'
                  ? 'bg-[#0A2240] text-[#E8CA7A]'
                  : 'text-[#334155] hover:bg-[#FBF6EA] hover:text-[#0A2240]'
              }`}
            >
              All Datesheet ({schedules.length})
            </button>
          </div>

          <Link
            to="/student/results"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-3 py-1.5 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
          >
            <span>View Results</span>
            <ArrowRight className="h-3.5 w-3.5" weight="bold" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="prestige-card rounded-xl p-8 text-center text-xs text-[#64748B]">
          Loading exam datesheet...
        </div>
      ) : visibleSchedules.length === 0 ? (
        <div className="prestige-card rounded-xl p-8 text-center text-xs text-[#64748B]">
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
                className="prestige-card flex flex-col justify-between rounded-xl border-t-4 border-t-[#C89B3C] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-tabular inline-flex items-center gap-1 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-2.5 py-1 text-[11px] font-semibold text-[#8C6A22]">
                      <Calendar className="h-3.5 w-3.5" weight="duotone" />
                      {day}, {date}
                    </span>
                    <StatusBadge label={s.countdown.label} tone={s.countdown.tone} />
                  </div>

                  <h2 className="font-heading mt-3 text-sm font-bold text-[#0A2240]">{s.subject}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#334155]">
                    <BookOpen className="h-3.5 w-3.5 text-[#C89B3C]" weight="duotone" />
                    {s.examName}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F3F6] pt-3 text-[11px] text-[#64748B]">
                  <span className="font-tabular inline-flex items-center gap-1 font-semibold text-[#0A2240]">
                    <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                    {s.startTime} – {s.endTime}
                  </span>
                  <span className="font-tabular inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#64748B]" />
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
