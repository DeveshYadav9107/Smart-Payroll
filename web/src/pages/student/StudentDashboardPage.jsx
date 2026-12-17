import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient.js';
import { extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    axiosClient
      .get('/student/dashboard')
      .then((res) => {
        if (active) setStats(res.data?.data?.stats || null);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load student metrics.'));
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: 'Attendance Marked', value: stats?.attendanceCount ?? '-' },
    { label: 'Pending Fee Records', value: stats?.pendingFees ?? '-' },
    { label: 'Pending Leaves', value: stats?.pendingLeaves ?? '-' },
    { label: 'Open Support Tickets', value: stats?.openTickets ?? '-' },
  ];

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          Welcome, {user?.firstName || user?.name}
        </h1>
        <p className="text-xs text-slate-500">
          Roll Number: {user?.rollNumber || 'N/A'} • Class: {user?.className || '-'} {user?.section || ''}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
