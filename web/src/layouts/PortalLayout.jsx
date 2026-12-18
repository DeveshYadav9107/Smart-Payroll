import { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { List, SignOut, X } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

const ROLE_TONE = {
  ADMIN: 'gold',
  STAFF: 'navy',
  STUDENT: 'info',
};

export function PortalLayout({ portalTitle, navItems = [] }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav = useMemo(() => {
    const exact = navItems.find((item) => item.end && location.pathname === item.to);
    if (exact) return exact;
    return (
      navItems.find((item) => !item.end && location.pathname.startsWith(item.to)) ||
      navItems[0] ||
      null
    );
  }, [navItems, location.pathname]);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const renderNavLinks = (onItemClick) => (
    <nav
      data-lenis-prevent
      className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2.5 py-3"
    >
      {navItems.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onItemClick}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-r-lg border-l-2 px-3 py-2 text-xs font-medium transition-colors ${
              isActive
                ? 'border-[#C89B3C] bg-[#C89B3C]/15 text-[#E8CA7A]'
                : 'border-transparent text-[#CBD5E1] hover:bg-white/8 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {Icon && (
                <Icon
                  className="h-4 w-4 shrink-0"
                  weight={isActive ? 'duotone' : 'regular'}
                />
              )}
              <span className="truncate">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0A2240]">
      {/* Fixed Desktop Navy Sidebar (window remains clean single Lenis scroll root) */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-[#081A33] bg-[#081A33] text-white">
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4">
          <img
            src="/rms-logo.png"
            alt="RMS World School"
            className="h-10 w-10 shrink-0 rounded-lg bg-white/95 object-contain p-1 shadow-xs"
          />
          <div className="min-w-0">
            <p className="font-heading truncate text-xs font-bold tracking-[0.06em] uppercase text-[#E8CA7A]">
              RMS World School
            </p>
            <p className="truncate text-[11px] font-medium text-slate-300">{portalTitle}</p>
          </div>
        </div>

        {renderNavLinks(undefined)}

        <div className="shrink-0 border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
          <p className="truncate font-medium text-slate-200">{user?.name}</p>
          <p className="font-tabular truncate text-[10px] text-[#E8CA7A]">
            {user?.userId || user?.email}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar (< lg) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#081A33]/60 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-[#081A33] text-white shadow-2xl">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/rms-logo.png"
                  alt="RMS World School"
                  className="h-9 w-9 shrink-0 rounded-lg bg-white/95 object-contain p-1"
                />
                <div className="min-w-0">
                  <p className="font-heading truncate text-xs font-bold tracking-wide uppercase text-[#E8CA7A]">
                    RMS World School
                  </p>
                  <p className="truncate text-[11px] text-slate-300">{portalTitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" weight="bold" />
              </button>
            </div>

            {renderNavLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#E6E8EC] bg-white/90 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:bg-[#FAF9F6] lg:hidden"
            >
              <List className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-heading truncate text-sm font-bold text-[#0A2240] lg:text-base">
                {activeNav?.label || portalTitle}
              </h1>
              <p className="hidden truncate text-[11px] text-[#64748B] sm:block">
                RMS World School • {portalTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-[#0A2240]">{user?.name}</p>
              <p className="font-tabular text-[11px] text-[#64748B]">
                {user?.userId ? `${user.userId} • ` : ''}
                {user?.email}
              </p>
            </div>
            <StatusBadge label={user?.role || 'USER'} tone={ROLE_TONE[user?.role] || 'navy'} />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-3 py-1.5 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
            >
              <SignOut className="h-3.5 w-3.5 text-[#C89B3C]" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 bg-[#FAF9F6] p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
