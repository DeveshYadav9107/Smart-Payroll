import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Calendar,
  CaretDown,
  CheckSquare,
  ClipboardText,
  Clock,
  FileText,
  List,
  LockKey,
  MagnifyingGlass,
  Megaphone,
  Newspaper,
  Question,
  SignOut,
  SquaresFour,
  User,
  UserCircle,
  UsersThree,
  Wallet,
  X,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSmoothScroll } from '../context/SmoothScrollContext.jsx';

const DESKTOP_SECTIONS = [
  { id: 'staff-top', label: 'Dashboard', icon: SquaresFour },
  { id: 'staff-feed', label: 'Happenings & Notices', icon: Newspaper },
  { id: 'staff-timetable', label: 'My Timetable', icon: Clock },
  { id: 'staff-attendance', label: 'Class Attendance', icon: CheckSquare },
  { id: 'staff-marks', label: 'Student Marks', icon: ClipboardText },
  { id: 'staff-hr', label: 'Salary, Leaves & Docs', icon: Wallet },
  { id: 'staff-support', label: 'Support & Holidays', icon: Question },
  { id: 'staff-authorities', label: 'School Authorities', icon: UsersThree },
];

const MOBILE_DRAWER_LINKS = [
  { to: '/staff', label: 'Dashboard', icon: SquaresFour, end: true },
  { to: '/staff/happenings', label: 'Campus Happenings', icon: Newspaper },
  { to: '/staff/timetable', label: 'My Timetable', icon: Clock },
  { to: '/staff/student-attendance', label: 'Class Attendance (P-1)', icon: CheckSquare },
  { to: '/staff/marks', label: 'Student Marks', icon: ClipboardText },
  { to: '/staff/announcements', label: 'Class Announcements', icon: Megaphone },
  { to: '/staff/payslips', label: 'Salary & Payslips', icon: Wallet },
  { to: '/staff/leaves', label: 'Leave Management', icon: Calendar },
  { to: '/staff/documents', label: 'My Documents', icon: FileText },
  { to: '/staff/support', label: 'Help & Support', icon: Question },
  { to: '/staff/profile', label: 'My Profile', icon: User },
  { to: '/staff/change-password', label: 'Change Password', icon: LockKey },
];

function getInitials(name) {
  return String(name || 'TR')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function StaffPortalLayout() {
  const { user, logout } = useAuth();
  const { scrollToSection } = useSmoothScroll();
  const navigate = useNavigate();
  const location = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('staff-top');
  const [searchQuery, setSearchQuery] = useState('');

  const profileMenuRef = useRef(null);
  const pendingScrollRef = useRef(null);

  const isIndexRoute = location.pathname === '/staff' || location.pathname === '/staff/';

  useEffect(() => {
    setDrawerOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isIndexRoute && pendingScrollRef.current) {
      const target = pendingScrollRef.current;
      pendingScrollRef.current = null;
      const t = setTimeout(() => {
        scrollToSection(target, -88);
        setActiveSection(target);
      }, 120);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [isIndexRoute, scrollToSection]);

  useEffect(() => {
    if (!isIndexRoute) return undefined;

    const observers = [];
    const timer = setTimeout(() => {
      DESKTOP_SECTIONS.forEach(({ id }) => {
        const el = document.getElementById(id);
        if (!el) return;
        const obs = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                setActiveSection(id);
              }
            });
          },
          { rootMargin: '-20% 0px -65% 0px', threshold: 0.05 }
        );
        obs.observe(el);
        observers.push(obs);
      });
    }, 350);

    return () => {
      clearTimeout(timer);
      observers.forEach((o) => o.disconnect());
    };
  }, [isIndexRoute]);

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen]);

  const handleDesktopNavClick = (sectionId) => {
    if (!isIndexRoute) {
      pendingScrollRef.current = sectionId;
      navigate('/staff');
      return;
    }
    setActiveSection(sectionId);
    scrollToSection(sectionId, -88);
  };

  const handleLogout = async () => {
    setDrawerOpen(false);
    setProfileMenuOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0A2240]">
      {/* Fixed Left Navy Sidebar — Desktop (>= lg) */}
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
            <p className="truncate text-[11px] font-medium text-slate-300">Faculty &amp; Staff</p>
          </div>
        </div>

        <nav
          data-lenis-prevent
          className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2.5 py-3.5"
        >
          {DESKTOP_SECTIONS.map(({ id, label, icon: Icon }) => {
            const active = isIndexRoute && activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleDesktopNavClick(id)}
                className={`flex w-full items-center gap-2.5 rounded-r-lg border-l-2 px-3 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#C89B3C] bg-[#C89B3C]/15 text-[#E8CA7A]'
                    : 'border-transparent text-[#CBD5E1] hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon
                  className="h-4 w-4 shrink-0"
                  weight={active ? 'duotone' : 'regular'}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
          <p className="truncate font-medium text-slate-200">{user?.name}</p>
          <p className="font-tabular truncate text-[10px] text-[#E8CA7A]">
            {user?.staffId || user?.userId || user?.email}
            {user?.departmentName ? ` • ${user.departmentName}` : ''}
          </p>
        </div>
      </aside>

      {/* Main Content Area — Single outer window scroll root for Lenis */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Desktop Sticky Top Header (>= lg) */}
        <header className="sticky top-0 z-20 hidden h-16 items-center justify-between gap-4 border-b border-[#E6E8EC] bg-white/95 px-6 backdrop-blur-xs lg:flex">
          <div className="relative w-full max-w-md">
            <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search announcements, marks, subjects, payslips..."
              className="w-full rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] py-2 pr-8 pl-9 text-xs text-[#0A2240] placeholder:text-[#94A3B8] focus:border-[#C89B3C] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#94A3B8] hover:text-[#0A2240]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleDesktopNavClick('staff-feed')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] text-[#0A2240] transition-colors hover:border-[#C89B3C]"
              title="Campus Happenings & Notices"
            >
              <Bell className="h-4 w-4" weight="duotone" />
            </button>

            {/* Profile Avatar Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 rounded-xl border border-[#E6E8EC] bg-white px-2.5 py-1.5 text-left transition-colors hover:border-[#C89B3C]"
              >
                {user?.photoUrl ? (
                  <img
                    src={user.photoUrl}
                    alt={user.name || 'Staff'}
                    className="h-7 w-7 rounded-full border border-[#C89B3C] object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C89B3C] bg-[#0A2240] text-[10px] font-bold text-[#E8CA7A]">
                    {getInitials(user?.name)}
                  </div>
                )}
                <div className="min-w-0 max-w-[150px]">
                  <p className="truncate text-xs font-semibold text-[#0A2240]">{user?.name}</p>
                  <p className="font-tabular truncate text-[10px] text-[#64748B]">
                    {user?.staffId || user?.userId || user?.designation || 'Faculty'}
                  </p>
                </div>
                <CaretDown
                  className={`h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E6E8EC] bg-white py-1.5 shadow-[0_12px_32px_rgba(10,34,64,0.12)]"
                >
                  <div className="border-b border-[#F1F3F6] px-3.5 py-2.5">
                    <p className="truncate text-xs font-bold text-[#0A2240]">{user?.name}</p>
                    <p className="font-tabular truncate text-[11px] text-[#8C6A22]">
                      {user?.staffId || user?.userId || user?.email}
                    </p>
                    {(user?.designation || user?.departmentName) && (
                      <p className="truncate text-[10px] text-[#64748B]">
                        {[user.designation, user.departmentName].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/staff/profile');
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#0A2240] transition-colors hover:bg-[#FAF9F6]"
                  >
                    <UserCircle className="h-4 w-4 text-[#0A2240]" weight="duotone" />
                    <span>My Profile</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/staff/change-password');
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#0A2240] transition-colors hover:bg-[#FAF9F6]"
                  >
                    <LockKey className="h-4 w-4 text-[#0A2240]" weight="duotone" />
                    <span>Change Password</span>
                  </button>

                  <div className="my-1 border-t border-[#F1F3F6]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                  >
                    <SignOut className="h-4 w-4 text-[#B91C1C]" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Sticky Top Header (< lg) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#081A33] px-3.5 text-white lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white"
              aria-label="Open menu"
            >
              <List className="h-5 w-5" />
            </button>
            <img
              src="/rms-logo.png"
              alt="RMS World School"
              className="h-8 w-8 rounded-md bg-white object-contain p-0.5"
            />
            <div className="min-w-0">
              <p className="font-heading truncate text-xs font-bold tracking-wide text-[#E8CA7A]">
                RMS World School
              </p>
              <p className="truncate text-[10px] text-slate-300">Faculty Portal</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/staff/profile')}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2 py-1"
          >
            {user?.photoUrl ? (
              <img
                src={user.photoUrl}
                alt={user.name || 'Staff'}
                className="h-6 w-6 rounded-full border border-[#C89B3C] object-cover"
              />
            ) : (
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C89B3C] text-[9px] font-bold text-[#0A2240]">
                {getInitials(user?.name)}
              </div>
            )}
            <span className="max-w-[85px] truncate text-[11px] font-medium text-white">
              {user?.name?.split(' ')[0] || 'Staff'}
            </span>
          </button>
        </header>

        {/* Mobile Drawer Sidebar (< lg) */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#081A33]/65 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white text-[#0A2240] shadow-2xl">
              {/* Warm Gold Drawer Header */}
              <div className="border-b border-[#E6D5A9] bg-gradient-to-b from-[#DFB963]/35 to-[#FBF6EA] px-4 py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    {user?.photoUrl ? (
                      <img
                        src={user.photoUrl}
                        alt={user.name || 'Staff'}
                        className="h-12 w-12 rounded-full border-2 border-[#C89B3C] object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#C89B3C] bg-[#0A2240] text-sm font-bold text-[#E8CA7A]">
                        {getInitials(user?.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-heading truncate text-sm font-bold text-[#0A2240]">
                        {user?.name}
                      </p>
                      <p className="font-tabular truncate text-[11px] font-semibold text-[#8C6A22]">
                        {user?.staffId || user?.userId || user?.email}
                      </p>
                      {user?.departmentName && (
                        <p className="truncate text-[10px] text-[#64748B]">
                          {user.departmentName}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="rounded-lg p-1 text-[#0A2240] hover:bg-white/60"
                    aria-label="Close drawer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <nav
                data-lenis-prevent
                className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2.5 py-3"
              >
                {MOBILE_DRAWER_LINKS.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                        isActive
                          ? 'border border-[#E6D5A9] bg-[#FBF6EA] font-semibold text-[#0A2240]'
                          : 'text-[#334155] hover:bg-[#FAF9F6] hover:text-[#0A2240]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-[#8C6A22]' : 'text-[#64748B]'
                          }`}
                          weight={isActive ? 'duotone' : 'regular'}
                        />
                        <span className="truncate">{label}</span>
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>

              <div className="border-t border-[#E6E8EC] p-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                >
                  <SignOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 px-4 pt-4 pb-20 sm:px-6 lg:py-6">
          <Outlet context={{ searchQuery, setSearchQuery }} />
        </main>

        {/* Mobile Fixed 2-Tab Bottom Bar (< lg) */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-[#E6E8EC] bg-white/95 backdrop-blur-xs lg:hidden">
          <NavLink
            to="/staff"
            end
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold ${
                isActive ? 'text-[#0A2240]' : 'text-[#64748B]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <SquaresFour
                  className={`h-5 w-5 ${isActive ? 'text-[#C89B3C]' : 'text-[#64748B]'}`}
                  weight={isActive ? 'duotone' : 'regular'}
                />
                <span>Dashboard</span>
              </>
            )}
          </NavLink>

          <NavLink
            to="/staff/happenings"
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold ${
                isActive ? 'text-[#0A2240]' : 'text-[#64748B]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Newspaper
                  className={`h-5 w-5 ${isActive ? 'text-[#C89B3C]' : 'text-[#64748B]'}`}
                  weight={isActive ? 'duotone' : 'regular'}
                />
                <span>Happenings</span>
              </>
            )}
          </NavLink>
        </nav>
      </div>
    </div>
  );
}
