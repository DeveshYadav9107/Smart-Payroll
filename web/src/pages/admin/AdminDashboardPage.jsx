import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient.js';
import { extractApiError } from '../../api/authApi.js';

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    axiosClient
      .get('/admin/dashboard')
      .then((res) => {
        if (active) setStats(res.data?.data?.stats || null);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load dashboard metrics.'));
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: 'Active Departments', value: stats?.totalDepartments ?? '-' },
    { label: 'Active Staff', value: stats?.totalStaff ?? '-' },
    { label: 'Active Students', value: stats?.totalStudents ?? '-' },
    { label: 'Pending Staff Leaves', value: stats?.pendingStaffLeaves ?? '-' },
    { label: 'Open Support Tickets', value: stats?.openSupportTickets ?? '-' },
  ];

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Admin Dashboard</h1>
        <p className="text-xs text-slate-500">Live overview from PostgreSQL</p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
