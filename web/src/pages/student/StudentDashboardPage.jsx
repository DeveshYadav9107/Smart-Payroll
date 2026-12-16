import { GraduationCap } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge.jsx';

export function StudentDashboardPage() {
  const modules = [
    'Class Timetable & Daily Attendance',
    'Exam Schedule & Published Results',
    'Fee Records, Payment Proofs & Receipts',
    'Leave Applications & Support Tickets',
  ];

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Student Portal</h1>
            <p className="text-sm text-slate-500">
              Academics, attendance history, fee payments, and notices.
            </p>
          </div>
        </div>
        <StatusBadge label="Student Role" tone="warning" />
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
