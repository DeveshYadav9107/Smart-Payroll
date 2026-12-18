import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Bus,
  Calendar,
  CaretDown,
  CaretRight,
  ClipboardText,
  Clock,
  FileText,
  GraduationCap,
  Key,
  List,
  LockKey,
  MagnifyingGlass,
  Newspaper,
  Question,
  Receipt,
  SignOut,
  SquaresFour,
  Trophy,
  User,
  UserCheck,
  UserCircle,
  X,
} from '@phosphor-icons/react';
import { studentApi } from '../api/studentApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSmoothScroll } from '../context/SmoothScrollContext.jsx';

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

const DRAWER_MENU_ITEMS = [
  { to: '/student/change-password', label: 'Change Password', icon: Key },
  { to: '/student/notifications', label: 'Announce', icon: Bell },
  { to: '/student/marks', label: 'View Marks', icon: ClipboardText },
  { to: '/student/attendance', label: 'Attendance', icon: Calendar },
  { to: '/student/results', label: 'Results', icon: GraduationCap },
  { to: '/student/exams', label: 'Exams (Datesheet)', icon: BookOpen },
  { to: '/student/fees', label: 'Fee Details & Pay', icon: Receipt },
  { to: '/student/fee-statements', label: 'Fee Statement', icon: FileText },
  { to: '/student/transport', label: 'Facilities & Transport', icon: Bus },
  { to: '/student/scholarships', label: 'Scholarships', icon: Trophy },
  { to: '/student/timetable', label: 'Time Table', icon: Calendar },
  { to: '/student/leaves', label: 'Leave Application', icon: FileText },
  { to: '/student/support', label: 'Help & Support', icon: Question },
  { to: '/student/profile', label: 'My Profile', icon: User },
];

const DESKTOP_SECTIONS = [
  { id: 'sec-top', label: 'Overview & Quick Links', icon: SquaresFour },
  { id: 'sec-feed', label: 'Happenings & Announce', icon: Newspaper },
  { id: 'sec-academics', label: 'Marks & Attendance', icon: ClipboardText },
  { id: 'sec-finance', label: 'Fee & Statements', icon: FileText },
  { id: 'sec-exams', label: 'Exams & Results', icon: BookOpen },
  { id: 'sec-facilities', label: 'Transport & Scholarships', icon: Bus },
  { id: 'sec-services', label: 'Timetable, Leaves & Help', icon: Clock },
  { id: 'sec-directory', label: 'Authorities & Teachers', icon: UserCheck },
];

function getInitials(user) {
  const first = (user?.firstName || user?.name || 'S').charAt(0).toUpperCase();
  const last = (user?.lastName || '').charAt(0).toUpperCase();
  return `${first}${last}`.trim() || 'S';
}

export function StudentPortalLayout() {
  const { user, logout } = useAuth();
  const { scrollToSection } = useSmoothScroll();
  const location = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [desktopFilterQuery, setDesktopFilterQuery] = useState('');
  const [announcementsCount, setAnnouncementsCount] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState('sec-top');

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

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
    setDrawerOpen(false);
  }, [location.pathname]);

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

  // Scroll-Spy via IntersectionObserver when on Desktop Single-Page view
  useEffect(() => {
    if (location.pathname !== '/student') return undefined;

    const sectionEls = DESKTOP_SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (sectionEls.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-20% 0px -65% 0px',
        threshold: [0.05, 0.25],
      }
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [location.pathname]);

  const currentPageTitle = useMemo(() => {
    const exactMatch = PAGE_TITLES.find((p) => p.exact && location.pathname === p.path);
    if (exactMatch) return exactMatch.title;
    const prefixMatch = PAGE_TITLES.find((p) => !p.exact && location.pathname.startsWith(p.path));
    return prefixMatch?.title || 'Student Portal';
  }, [location.pathname]);

  const filteredDrawerItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return DRAWER_MENU_ITEMS;
    return DRAWER_MENU_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [menuSearch]);

  const handleDesktopSectionClick = (sectionId) => {
    setActiveSectionId(sectionId);
    if (location.pathname !== '/student') {
      navigate('/student');
      setTimeout(() => {
        scrollToSection(sectionId, -88);
      }, 160);
      return;
    }
    scrollToSection(sectionId, -88);
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    setDrawerOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const photoUrl = user?.photoUrl || null;
  const initials = getInitials(user);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0A2240]">
      {/* Fixed Desktop Left Deep Navy Sidebar (window remains clean single Lenis scroll root) */}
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
            <p className="truncate text-[11px] font-medium text-slate-300">Student Portal</p>
          </div>
        </div>

        {/* Desktop Student Identity Strip */}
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

        {/* Smooth-Scroll Section Anchors (Scroll-Spy synced) */}
        <nav
          data-lenis-prevent
          className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2.5 py-3"
        >
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Portal Sections
          </p>
          {DESKTOP_SECTIONS.map(({ id, label, icon: Icon }) => {
            const isActive = location.pathname === '/student' && activeSectionId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleDesktopSectionClick(id)}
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

      {/* Mobile & Tablet Slide-Out Drawer (< lg) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#081A33]/60 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[82%] max-w-xs flex-col bg-white shadow-2xl">
            <div className="relative border-b border-[#E6D5A9] bg-[#FBF6EA] px-4 pt-6 pb-5 text-center">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="absolute top-3 right-3 rounded-full border border-[#E6D5A9] bg-white p-1.5 text-[#0A2240] transition-colors hover:bg-[#FAF9F6]"
                aria-label="Close Menu"
              >
                <X className="h-4 w-4" weight="bold" />
              </button>

              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={user?.name}
                  className="mx-auto h-20 w-20 rounded-full border-4 border-white object-cover shadow-md"
                />
              ) : (
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-[#0A2240] text-xl font-bold text-[#E8CA7A] shadow-md">
                  {initials}
                </div>
              )}

              <h2 className="font-heading mt-2.5 text-sm font-bold text-[#0A2240]">{user?.name}</h2>
              <p className="font-tabular text-xs font-semibold text-[#8C6A22]">
                {user?.userId || user?.rollNumber}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#334155]">
                Class {user?.className} — Section {user?.section}
              </p>
            </div>

            <div className="border-b border-[#E6E8EC] px-3 py-2.5">
              <div className="relative">
                <MagnifyingGlass className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Search menu..."
                  className="w-full rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] py-2 pr-3 pl-9 text-xs text-[#0A2240] placeholder:text-[#64748B] focus:border-[#C89B3C] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <nav
              data-lenis-prevent
              className="custom-scrollbar flex-1 divide-y divide-[#F1F3F6] overflow-y-auto overscroll-contain px-2 py-1"
            >
              {filteredDrawerItems.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#64748B]">
                  No matching features found.
                </p>
              ) : (
                filteredDrawerItems.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#FBF6EA] text-[#0A2240]'
                          : 'text-[#334155] hover:bg-[#FAF9F6]'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] text-[#8C6A22]">
                        <Icon className="h-4 w-4" />
                      </span>
                      {label}
                    </span>
                    <CaretRight className="h-4 w-4 text-[#64748B]" />
                  </NavLink>
                ))
              )}
            </nav>

            <div className="border-t border-[#E6E8EC] p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A2240] py-2.5 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#13345E]"
              >
                <span>Sign Out</span>
                <ArrowRight className="h-4 w-4 text-[#E8CA7A]" weight="bold" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column (shifted right for fixed desktop sidebar; window remains outer scroll root) */}
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#E6E8EC] bg-white/95 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:bg-[#FBF6EA]"
              aria-label="Open Menu"
            >
              <List className="h-5 w-5 text-[#8C6A22]" />
            </button>
          </div>

          <div className="min-w-0 text-center lg:text-left">
            <h1 className="font-heading truncate text-sm font-bold text-[#0A2240] lg:text-base">
              {location.pathname === '/student' ? 'Dashboard' : currentPageTitle}
            </h1>
            <p className="hidden truncate text-[11px] text-[#64748B] lg:block">
              RMS Portal / Student Dashboard{user?.academicYear ? ` • ${user.academicYear}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {location.pathname === '/student' && (
              <div className="relative hidden md:block">
                <MagnifyingGlass className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
                <input
                  type="text"
                  value={desktopFilterQuery}
                  onChange={(e) => setDesktopFilterQuery(e.target.value)}
                  placeholder="Filter notices & links..."
                  className="w-48 rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] py-1.5 pr-3 pl-8 text-xs text-[#0A2240] placeholder:text-[#64748B] transition-colors focus:border-[#C89B3C] focus:bg-white focus:outline-none lg:w-56"
                />
              </div>
            )}

            <span className="font-tabular hidden items-center rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-medium text-[#64748B] xl:inline-flex">
              {formattedToday}
            </span>

            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 1024) {
                  handleDesktopSectionClick('sec-feed');
                } else {
                  navigate('/student/notifications');
                }
              }}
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

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 sm:p-6 lg:pb-10">
          <Outlet context={{ searchQuery: desktopFilterQuery, setSearchQuery: setDesktopFilterQuery }} />
        </main>
      </div>

      {/* Fixed Mobile Bottom Nav (Strictly 2 Tabs on < lg) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-2 border-t border-[#E6E8EC] bg-white shadow-lg lg:hidden">
        <NavLink
          to="/student"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              isActive
                ? 'border-t-2 border-[#C89B3C] bg-[#FBF6EA] text-[#0A2240]'
                : 'text-[#64748B]'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <SquaresFour className="h-5 w-5" weight={isActive ? 'duotone' : 'regular'} />
              <span>Dashboard</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/student/happenings"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              isActive
                ? 'border-t-2 border-[#C89B3C] bg-[#FBF6EA] text-[#0A2240]'
                : 'text-[#64748B]'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Newspaper className="h-5 w-5" weight={isActive ? 'duotone' : 'regular'} />
              <span>Happenings</span>
            </>
          )}
        </NavLink>
      </nav>
    </div>
  );
}
