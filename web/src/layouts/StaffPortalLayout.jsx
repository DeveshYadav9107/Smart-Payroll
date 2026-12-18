import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CaretDown,
  CheckSquare,
  ClipboardText,
  Clock,
  List,
  LockKey,
  MagnifyingGlass,
  Newspaper,
  Question,
  SignOut,
  SquaresFour,
  UserCircle,
  UsersThree,
  Wallet,
  X,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import { useActiveSectionSpy } from '../hooks/useActiveSectionSpy.js';
import { useSidebarToggle } from '../hooks/useSidebarToggle.js';

const STAFF_SECTIONS = [
  { id: 'staff-top', label: 'Dashboard', icon: SquaresFour },
  { id: 'staff-feed', label: 'Happenings & Notices', icon: Newspaper },
  { id: 'staff-timetable', label: 'My Timetable', icon: Clock },
  { id: 'staff-attendance', label: 'Class Attendance', icon: CheckSquare },
  { id: 'staff-marks', label: 'Student Marks', icon: ClipboardText },
  { id: 'staff-hr', label: 'Salary, Leaves & Docs', icon: Wallet },
  { id: 'staff-support', label: 'Support & Holidays', icon: Question },
  { id: 'staff-authorities', label: 'School Authorities', icon: UsersThree },
];

const STAFF_SECTION_IDS = STAFF_SECTIONS.map((s) => s.id);

const SUB_PAGE_TITLES = [
  { prefix: '/staff/profile', title: 'My Profile' },
  { prefix: '/staff/change-password', title: 'Change Password' },
  { prefix: '/staff/payslips', title: 'Salary & Payslips' },
  { prefix: '/staff/happenings', title: 'Campus Happenings' },
  { prefix: '/staff/timetable', title: 'My Timetable' },
  { prefix: '/staff/student-attendance', title: 'Class Attendance' },
  { prefix: '/staff/marks', title: 'Student Marks' },
  { prefix: '/staff/announcements', title: 'Class Announcements' },
  { prefix: '/staff/leaves', title: 'Leave Management' },
  { prefix: '/staff/documents', title: 'My Documents' },
  { prefix: '/staff/support', title: 'Help & Support' },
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
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isDesktop,
    isSidebarOpen,
    setIsSidebarOpen,
    toggleSidebar,
    closeSidebarOnMobile,
    resizeScroll,
  } = useSidebarToggle();

  const isIndexRoute = location.pathname === '/staff' || location.pathname === '/staff/';

  const { activeSectionId, scrollToTrackedSection } = useActiveSectionSpy({
    sectionIds: STAFF_SECTION_IDS,
    isActiveRoute: isIndexRoute,
    headerOffset: 140,
  });

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const profileMenuRef = useRef(null);
  const pendingScrollRef = useRef(null);

  useEffect(() => {
    setProfileMenuOpen(false);
    closeSidebarOnMobile();
  }, [location.pathname, closeSidebarOnMobile]);

  useEffect(() => {
    if (isIndexRoute && pendingScrollRef.current) {
      const target = pendingScrollRef.current;
      pendingScrollRef.current = null;
      const t = window.setTimeout(() => {
        scrollToTrackedSection(target, -88);
      }, 150);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [isIndexRoute, scrollToTrackedSection]);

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

  const currentPageTitle = useMemo(() => {
    if (isIndexRoute) return 'Faculty Dashboard';
    return (
      SUB_PAGE_TITLES.find((item) => location.pathname.startsWith(item.prefix))?.title ||
      'Faculty Portal'
    );
  }, [isIndexRoute, location.pathname]);

  const handleSectionNavClick = (sectionId) => {
    closeSidebarOnMobile();
    if (!isIndexRoute) {
      pendingScrollRef.current = sectionId;
      navigate('/staff');
      return;
    }
    scrollToTrackedSection(sectionId, -88);
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    setIsSidebarOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0A2240]">
      {/* Mobile / Tablet Translucent Backdrop when Unified Sidebar is Open */}
      {!isDesktop && isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0A2240]/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Unified Collapsible Deep Navy Sidebar across ALL viewports */}
      <aside
        aria-label="Staff navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#081A33] bg-[#081A33] text-white transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4">
          <div className="flex min-w-0 items-center gap-3">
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

          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" weight="bold" />
          </button>
        </div>

        <nav
          data-lenis-prevent
          className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2.5 py-3.5"
        >
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Portal Sections
          </p>
          {STAFF_SECTIONS.map(({ id, label, icon: Icon }) => {
            const active = isIndexRoute && activeSectionId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSectionNavClick(id)}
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

      {/* Main Content Area — expands to 100% viewport width when sidebar collapses */}
      <div
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget) resizeScroll?.();
        }}
        className={`flex min-h-screen min-w-0 flex-col overflow-x-clip transition-[padding] duration-300 ease-in-out ${
          isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
        }`}
      >
        {/* Unified Sticky Top Header across ALL viewports */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#E6E8EC] bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
              aria-expanded={isSidebarOpen}
              title={isSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#0A2240] transition-colors hover:bg-slate-100"
            >
              <List className="h-5 w-5" weight="regular" />
            </button>

            <div className="min-w-0 lg:hidden">
              <p className="font-heading truncate text-sm font-bold text-[#0A2240]">
                {currentPageTitle}
              </p>
              <p className="truncate text-[10px] text-[#64748B]">RMS Faculty Portal</p>
            </div>

            {isIndexRoute ? (
              <div className="relative hidden w-full max-w-md lg:block">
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
            ) : (
              <div className="hidden min-w-0 lg:block">
                <p className="font-heading truncate text-sm font-bold text-[#0A2240]">
                  {currentPageTitle}
                </p>
                <p className="truncate text-[11px] text-[#64748B]">RMS Portal / Faculty</p>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSectionNavClick('staff-feed')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] text-[#0A2240] transition-colors hover:border-[#C89B3C]"
              title="Campus Happenings & Notices"
              aria-label="Campus Happenings & Notices"
            >
              <Bell className="h-4 w-4" weight="duotone" />
            </button>

            {/* Top-Right Profile Avatar Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-xl border border-[#E6E8EC] bg-white px-2.5 py-1.5 text-left transition-colors hover:border-[#C89B3C]"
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
                <div className="hidden min-w-0 max-w-[140px] sm:block">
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

        {/* Main Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 pb-16 sm:px-6 lg:py-6">
          <Outlet
            context={{
              searchQuery,
              setSearchQuery,
              activeSectionId,
              scrollToSection: scrollToTrackedSection,
            }}
          />
        </main>
      </div>
    </div>
  );
}
