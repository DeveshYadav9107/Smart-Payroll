import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

export function StudentNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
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
        if (active) setError(extractApiError(err, 'Failed to fetch notifications.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">Notifications</h1>
        <p className="text-xs text-slate-500">
          School-wide and class-specific announcements
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            Loading notices...
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            No notifications available yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
                    <Bell className="h-3.5 w-3.5" />
                  </span>
                  <h2 className="text-sm font-semibold text-[#0B2545]">{n.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    label={
                      n.isGlobal
                        ? 'Global'
                        : n.targetClass
                          ? `Class ${n.targetClass}`
                          : 'Students'
                    }
                    tone={n.isGlobal ? 'success' : 'neutral'}
                  />
                  <span className="text-[11px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{n.message}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
