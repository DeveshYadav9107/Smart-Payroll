import { Users } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge.jsx';

export function StaffDashboardPage() {
  const modules = [
    'GPS Punch In / Punch Out Attendance',
    'Attendance Correction & Leave Requests',
    'Monthly Payslips & Bank Verification',
    'Cloud Document Vault & Support Tickets',
  ];

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Staff Portal</h1>
            <p className="text-sm text-slate-500">
              Attendance tracking, leave management, payslips, and support.
            </p>
          </div>
        </div>
        <StatusBadge label="Staff Role" tone="success" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {modules.map((title) => (
          <div
            key={title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Scaffolded module workspace ready for API integration.
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
