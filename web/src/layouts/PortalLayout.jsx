import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

const ROLE_TONE = {
  ADMIN: 'navy',
  STAFF: 'gold',
  STUDENT: 'gold',
};

export function PortalLayout({ portalTitle, navItems }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#081B33] to-[#0B2545] text-white">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-4">
        <img
          src="/rms-logo.png"
          alt="RMS World School"
          className="h-10 w-10 shrink-0 rounded-lg bg-white/95 object-contain p-1 shadow-xs"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-white">
            RMS World School
          </p>
          <p className="truncate text-[11px] font-medium text-[#E3C68A]">{portalTitle}</p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={Boolean(end)}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-r-lg px-3 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-l-4 border-[#C5A059] bg-[#C5A059]/20 text-[#E3C68A]'
                  : 'border-l-4 border-transparent text-[#CBD5E1] hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 px-4 py-3 text-[10px] text-[#CBD5E1]/70">
        RMS Group of Institutions • CBSE
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8FB] text-[#0B2545]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#081B33] bg-[#081B33] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#081B33]/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 w-64 border-r border-[#081B33] bg-[#081B33]">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1 text-[#CBD5E1] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#E5E9F2] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-[#0B2545] hover:bg-[#FAF6EC] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <span className="text-sm font-bold text-[#0B2545]">{portalTitle}</span>
              <span className="ml-2 hidden text-[11px] font-medium text-[#64748B] sm:inline">
                RMS World School ERP
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-[#0B2545]">{user?.name}</p>
              <p className="text-[11px] text-[#64748B]">
                {user?.userId ? `${user.userId} • ` : ''}
                {user?.email}
              </p>
            </div>
            <StatusBadge
              label={user?.role || 'USER'}
              tone={ROLE_TONE[user?.role] || 'navy'}
            />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E9F2] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] transition hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#C5A059]" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
