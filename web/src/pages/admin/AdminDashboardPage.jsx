import { ShieldCheck } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge.jsx';

export function AdminDashboardPage() {
  const modules = [
    'School Profile & Academic Setup',
    'Departments, Holidays & Number Series',
    'Staff Onboarding & Payroll Processing',
    'Student Admissions, Fees & Verification',
  ];

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Admin Portal</h1>
            <p className="text-sm text-slate-500">
              Centralized institution setup, payroll governance, and fee verification.
            </p>
          </div>
        </div>
        <StatusBadge label="Admin Role" tone="neutral" />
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
