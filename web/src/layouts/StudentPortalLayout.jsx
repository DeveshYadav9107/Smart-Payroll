import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Bus,
  CaretDown,
  ClipboardText,
  Clock,
  FileText,
  List,
  LockKey,
  MagnifyingGlass,
  Newspaper,
  SignOut,
  SquaresFour,
  UserCheck,
  UserCircle,
  X,
} from '@phosphor-icons/react';
import { studentApi } from '../api/studentApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useActiveSectionSpy } from '../hooks/useActiveSectionSpy.js';
import { useSidebarToggle } from '../hooks/useSidebarToggle.js';

const PAGE_TITLES = [
  { path: '/student', exact: true, title: 'Dashboard' },
  { path: '/student/happenings', title: 'Happenings' },
  { path: '/student/notifications', title: 'Announce' },
  { path: '/student/fee-statements', title: 'Fee Statement' },
  { path: '/student/attendance', title: 'Attendance' },
  { path: '/student/marks', title: 'View Marks' },
  { path: '/student/results', title: 'Results' },
  { path: '/student/exams', title: 'Exams (Datesheet)' },
  { path: '/student/fees', title: 'Fee Details & Pay' },
  { path: '/student/transport', title: 'Facilities & Transport' },
  { path: '/student/scholarships', title: 'Scholarships' },
  { path: '/student/timetable', title: 'Time Table' },
  { path: '/student/leaves', title: 'Leave Application' },
  { path: '/student/support', title: 'Help & Support' },
  { path: '/student/profile', title: 'My Profile' },
  { path: '/student/change-password', title: 'Change Password' },
];

const STUDENT_SECTIONS = [
  { id: 'sec-top', label: 'Overview & Quick Links', icon: SquaresFour },
  { id: 'sec-feed', label: 'Happenings & Announce', icon: Newspaper },
  { id: 'sec-academics', label: 'Marks & Attendance', icon: ClipboardText },
  { id: 'sec-finance', label: 'Fee & Statements', icon: FileText },
  { id: 'sec-exams', label: 'Exams & Results', icon: BookOpen },
  { id: 'sec-facilities', label: 'Transport & Scholarships', icon: Bus },
  { id: 'sec-services', label: 'Timetable, Leaves & Help', icon: Clock },
  { id: 'sec-directory', label: 'Authorities & Teachers', icon: UserCheck },
];

const STUDENT_SECTION_IDS = STUDENT_SECTIONS.map((s) => s.id);

function getInitials(user) {
  const first = (user?.firstName || user?.name || 'S').charAt(0).toUpperCase();
  const last = (user?.lastName || '').charAt(0).toUpperCase();
  return `${first}${last}`.trim() || 'S';
}

export function StudentPortalLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    isDesktop,
    isSidebarOpen,
    setIsSidebarOpen,
    toggleSidebar,
    closeSidebarOnMobile,
    resizeScroll,
  } = useSidebarToggle();

  const isIndexRoute = location.pathname === '/student' || location.pathname === '/student/';

  const { activeSectionId, scrollToTrackedSection } = useActiveSectionSpy({
    sectionIds: STUDENT_SECTION_IDS,
    isActiveRoute: isIndexRoute,
    headerOffset: 140,
  });

  const [filterQuery, setFilterQuery] = useState('');
  const [announcementsCount, setAnnouncementsCount] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const profileMenuRef = useRef(null);
  const pendingScrollRef = useRef(null);

  const formattedToday = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    []
  );

  useEffect(() => {
    setProfileMenuOpen(false);
    closeSidebarOnMobile();
  }, [location.pathname, closeSidebarOnMobile]);

  useEffect(() => {
    if (isIndexRoute && pendingScrollRef.current) {
      const target = pendingScrollRef.current;
      pendingScrollRef.current = null;
      const timer = window.setTimeout(() => {
        scrollToTrackedSection(target, -88);
      }, 150);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [isIndexRoute, scrollToTrackedSection]);

  useEffect(() => {
    if (!profileMenuOpen) return undefined;

    const handleOutsideClick = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    let active = true;
    studentApi
      .getDashboard()
      .then((res) => {
        if (active && typeof res.data?.announcementsCount === 'number') {
          setAnnouncementsCount(res.data.announcementsCount);
        }
      })
      .catch(() => {
        // Silent badge fetch
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const currentPageTitle = useMemo(() => {
    const exactMatch = PAGE_TITLES.find((p) => p.exact && location.pathname === p.path);
    if (exactMatch) return exactMatch.title;
    const prefixMatch = PAGE_TITLES.find((p) => !p.exact && location.pathname.startsWith(p.path));
    return prefixMatch?.title || 'Student Portal';
  }, [location.pathname]);

  const handleSectionClick = (sectionId) => {
    closeSidebarOnMobile();
    if (!isIndexRoute) {
      pendingScrollRef.current = sectionId;
      navigate('/student');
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

  const photoUrl = user?.photoUrl || null;
  const initials = getInitials(user);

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
        aria-label="Student navigation"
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
              <p className="truncate text-[11px] font-medium text-slate-300">Student Portal</p>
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

        {/* Student Identity Strip */}
        <div className="shrink-0 border-b border-white/10 bg-white/5 px-4 py-3">
          <div className="flex items-center gap-3">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={user?.name}
                className="h-10 w-10 shrink-0 rounded-full border-2 border-[#C89B3C] object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#C89B3C] bg-[#C89B3C]/20 text-xs font-bold text-[#E8CA7A]">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
              <p className="truncate text-[11px] text-[#E8CA7A]">
                Class {user?.className} — Section {user?.section}
              </p>
              <p className="font-tabular truncate text-[10px] text-slate-300">
                Roll: {user?.userId || user?.rollNumber}
              </p>
            </div>
          </div>
        </div>

        {/* Smooth-Scroll Section Anchors (Deterministic Scroll-Spy synced) */}
        <nav
          data-lenis-prevent
          className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2.5 py-3"
        >
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Portal Sections
          </p>
          {STUDENT_SECTIONS.map(({ id, label, icon: Icon }) => {
            const isActive = isIndexRoute && activeSectionId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSectionClick(id)}
                className={`flex w-full items-center gap-2.5 rounded-r-lg border-l-2 px-3 py-2 text-left text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-[#C89B3C] bg-[#C89B3C]/15 text-[#E8CA7A]'
                    : 'border-transparent text-[#CBD5E1] hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon
                  className="h-4 w-4 shrink-0"
                  weight={isActive ? 'duotone' : 'regular'}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Column — expands to 100% viewport width when sidebar collapses */}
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
          <div className="flex min-w-0 items-center gap-3">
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

            <div className="min-w-0">
              <h1 className="font-heading truncate text-sm font-bold text-[#0A2240] lg:text-base">
                {isIndexRoute ? 'Dashboard' : currentPageTitle}
              </h1>
              <p className="hidden truncate text-[11px] text-[#64748B] sm:block">
                RMS Portal / Student Dashboard{user?.academicYear ? ` • ${user.academicYear}` : ''}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {isIndexRoute && (
              <div className="relative hidden md:block">
                <MagnifyingGlass className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Filter notices & links..."
                  className="w-44 rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] py-1.5 pr-3 pl-8 text-xs text-[#0A2240] placeholder:text-[#64748B] transition-colors focus:border-[#C89B3C] focus:bg-white focus:outline-none lg:w-56"
                />
              </div>
            )}

            <span className="font-tabular hidden items-center rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-medium text-[#64748B] xl:inline-flex">
              {formattedToday}
            </span>

            <button
              type="button"
              onClick={() => handleSectionClick('sec-feed')}
              className="relative rounded-lg border border-[#E6E8EC] bg-white p-2 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
              aria-label="Announcements"
            >
              <Bell className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
              {announcementsCount > 0 && (
                <span className="font-tabular absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C89B3C] px-1 text-[10px] font-bold text-[#0A2240]">
                  {announcementsCount > 99 ? '99+' : announcementsCount}
                </span>
              )}
            </button>

            {/* Interactive Top-Right Profile Avatar Dropdown */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E6E8EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
              >
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={user?.name}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0A2240] text-[10px] font-bold text-[#E8CA7A]">
                    {initials}
                  </span>
                )}
                <span className="hidden sm:inline">{user?.firstName || user?.name}</span>
                <CaretDown
                  className={`h-3.5 w-3.5 text-[#64748B] transition-transform ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 origin-top-right overflow-hidden rounded-xl border border-[#E6E8EC] bg-white shadow-lg"
                >
                  <div className="border-b border-[#F1F3F6] bg-[#FBF6EA] px-4 py-3">
                    <p className="font-heading truncate text-xs font-bold text-[#0A2240]">
                      {user?.name}
                    </p>
                    <p className="font-tabular mt-0.5 text-[11px] font-medium text-[#8C6A22]">
                      Roll #{user?.rollNumber || user?.userId || '-'}
                    </p>
                    <p className="text-[11px] text-[#334155]">
                      Class {user?.className} — Section {user?.section}
                    </p>
                  </div>

                  <div className="py-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/student/profile');
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-[#0A2240] transition-colors hover:bg-[#FAF9F6]"
                    >
                      <UserCircle className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
                      <span>My Profile</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/student/change-password');
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-[#0A2240] transition-colors hover:bg-[#FAF9F6]"
                    >
                      <LockKey className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
                      <span>Change Password</span>
                    </button>
                  </div>

                  <div className="border-t border-[#F1F3F6] py-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                    >
                      <SignOut className="h-4 w-4" weight="bold" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-20 sm:p-6 lg:pb-16">
          <Outlet
            context={{
              searchQuery: filterQuery,
              setSearchQuery: setFilterQuery,
              activeSectionId,
              scrollToSection: scrollToTrackedSection,
            }}
          />
        </main>
      </div>
    </div>
  );
}
