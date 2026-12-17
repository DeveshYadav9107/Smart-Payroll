import { Link } from 'react-router-dom';
import { Building2, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const portals = [
  {
    title: 'Admin Portal',
    description: 'School master setup, payroll runs, fee verification, and reports.',
    to: '/admin/login',
    icon: ShieldCheck,
    accent: 'bg-indigo-50 text-indigo-600',
  },
  {
    title: 'Staff Portal',
    description: 'Attendance punch, leave requests, monthly payslips, and documents.',
    to: '/staff/login',
    icon: Users,
    accent: 'bg-emerald-50 text-emerald-600',
  },
  {
    title: 'Student Portal',
    description: 'Attendance, timetable, exam schedules, fee receipts, and notices.',
    to: '/student/login',
    icon: GraduationCap,
    accent: 'bg-amber-50 text-amber-600',
  },
];

export function RoleSelectionPage() {
  const { user } = useAuth();
  const appTitle = import.meta.env.VITE_APP_NAME?.trim() || 'Smart-Payroll';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white">
          <Building2 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{appTitle}</h1>
        <p className="mt-1 text-sm text-slate-600">
          School Management, Staff Payroll, Attendance & Student ERP
        </p>
      </div>

      {user && (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm text-indigo-900">
          <span>
            Signed in as <strong>{user.name}</strong> ({user.role})
          </span>
          <Link
            to={`/${user.role.toLowerCase()}`}
            className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700"
          >
            Continue to Portal
          </Link>
        </div>
      )}

      <div className="grid w-full max-w-4xl gap-5 sm:grid-cols-3">
        {portals.map(({ title, description, to, icon: Icon, accent }) => (
          <Link
            key={to}
            to={to}
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
          >
            <div>
              <div
                className={`mb-4 flex h-11 w-11 items-center justify-center rounded-lg ${accent}`}
              >
                <Icon className="h-6 w-6" />
              </div>
              <h2 className="text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                {title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{description}</p>
            </div>
            <span className="mt-5 inline-flex items-center text-xs font-semibold text-indigo-600">
              Sign in &rarr;
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
