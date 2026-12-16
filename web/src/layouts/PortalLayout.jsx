import { Link, Outlet, useLocation } from 'react-router-dom';
import { Building2, ShieldCheck, Users, GraduationCap, LogIn } from 'lucide-react';

const navLinks = [
  { to: '/login', label: 'Sign In', icon: LogIn },
  { to: '/admin', label: 'Admin Portal', icon: ShieldCheck },
  { to: '/staff', label: 'Staff Portal', icon: Users },
  { to: '/student', label: 'Student Portal', icon: GraduationCap },
];

export function PortalLayout() {
  const location = useLocation();
  const appTitle = import.meta.env.VITE_APP_NAME?.trim() || 'Smart-Payroll';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="text-lg tracking-tight">{appTitle}</span>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            {navLinks.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
