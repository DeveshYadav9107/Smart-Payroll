import { useEffect, useMemo, useState } from 'react';
import { Bell, Pin } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function categoryTone(cat) {
  if (cat === 'EXAM' || cat === 'FEE') return 'danger';
  if (cat === 'MARKS' || cat === 'SCHOLARSHIP') return 'gold';
  if (cat === 'EVENT') return 'navy';
  return 'neutral';
}

export function StudentNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .listNotifications()
      .then((res) => {
        if (active) setNotifications(res.data?.notifications || []);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to fetch announcements.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!categoryFilter) return notifications;
    return notifications.filter((n) => (n.category || 'GENERAL') === categoryFilter);
  }, [notifications, categoryFilter]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">Announce &amp; Notices</h1>
          <p className="text-xs text-slate-500">
            Official school broadcasts and subject-level announcements from your teachers
          </p>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-xs font-medium text-[#0B2545]"
        >
          <option value="">All Categories</option>
          <option value="GENERAL">General</option>
          <option value="EXAM">Exam</option>
          <option value="MARKS">Marks</option>
          <option value="SCHOLARSHIP">Scholarship</option>
          <option value="FEE">Fee</option>
          <option value="EVENT">Event</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            Loading announcements...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            No announcements available yet.
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className="rounded-2xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
                    <Bell className="h-3.5 w-3.5" />
                  </span>
                  <h2 className="text-sm font-bold text-[#0B2545]">{n.title}</h2>
                  {n.isPinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0B2545] px-2 py-0.5 text-[10px] font-bold text-[#E3C68A]">
                      <Pin className="h-3 w-3" />
                      PINNED
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge
                    label={n.category || 'GENERAL'}
                    tone={categoryTone(n.category)}
                  />
                  <StatusBadge
                    label={
                      n.isGlobal
                        ? 'School-Wide'
                        : n.targetClass
                          ? `Class ${n.targetClass}`
                          : 'Students'
                    }
                    tone={n.isGlobal ? 'success' : 'neutral'}
                  />
                  {n.targetSubject && (
                    <StatusBadge label={n.targetSubject} tone="gold" />
                  )}
                </div>
              </div>

              <p className="mt-2.5 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                {n.message}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                <span>
                  Posted by:{' '}
                  <span className="font-semibold text-[#0B2545]">
                    {n.postedByRole === 'STAFF'
                      ? `${n.postedByName || 'Teacher'}${n.targetSubject ? ` (${n.targetSubject})` : ''}`
                      : n.postedByName || 'School Administration'}
                  </span>
                </span>
                <span>{new Date(n.createdAt).toLocaleString()}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
