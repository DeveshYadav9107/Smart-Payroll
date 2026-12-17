import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  Bus,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HelpCircle,
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  Newspaper,
  Receipt,
  Search,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { studentApi } from '../api/studentApi.js';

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
  { to: '/student/change-password', label: 'Change Password', icon: KeyRound },
  { to: '/student/notifications', label: 'Announce', icon: Bell },
  { to: '/student/marks', label: 'View Marks', icon: ClipboardCheck },
  { to: '/student/attendance', label: 'Attendance', icon: CalendarDays },
  { to: '/student/results', label: 'Results', icon: GraduationCap },
  { to: '/student/exams', label: 'Exams (Datesheet)', icon: BookOpen },
  { to: '/student/fees', label: 'Fee Details & Pay', icon: Receipt },
  { to: '/student/fee-statements', label: 'Fee Statement', icon: FileSpreadsheet },
  { to: '/student/transport', label: 'Facilities & Transport', icon: Bus },
  { to: '/student/scholarships', label: 'Scholarships', icon: Award },
  { to: '/student/timetable', label: 'Time Table', icon: CalendarDays },
  { to: '/student/leaves', label: 'Leave Application', icon: FileText },
  { to: '/student/support', label: 'Help & Support', icon: HelpCircle },
  { to: '/student/profile', label: 'My Profile', icon: User },
];

const DESKTOP_SIDEBAR_ITEMS = [
  { to: '/student', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/student/happenings', label: 'Happenings', icon: Newspaper },
  { to: '/student/notifications', label: 'Announce', icon: Bell },
  { to: '/student/fee-statements', label: 'Fee Statement', icon: FileSpreadsheet },
  { to: '/student/attendance', label: 'Attendance', icon: CalendarDays },
  { to: '/student/marks', label: 'View Marks', icon: ClipboardCheck },
  { to: '/student/results', label: 'Results', icon: GraduationCap },
  { to: '/student/exams', label: 'Exams (Datesheet)', icon: BookOpen },
  { to: '/student/fees', label: 'Fee Details & Pay', icon: Receipt },
  { to: '/student/transport', label: 'Facilities & Transport', icon: Bus },
  { to: '/student/scholarships', label: 'Scholarships', icon: Award },
  { to: '/student/timetable', label: 'Time Table', icon: CalendarDays },
  { to: '/student/leaves', label: 'Leave Application', icon: FileText },
  { to: '/student/support', label: 'Help & Support', icon: HelpCircle },
  { to: '/student/profile', label: 'My Profile', icon: User },
  { to: '/student/change-password', label: 'Change Password', icon: KeyRound },
];

function getInitials(user) {
  const first = (user?.firstName || user?.name || 'S').charAt(0).toUpperCase();
  const last = (user?.lastName || '').charAt(0).toUpperCase();
  return `${first}${last}`.trim() || 'S';
}

export function StudentPortalLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [announcementsCount, setAnnouncementsCount] = useState(0);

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
    const exactMatch = PAGE_TITLES.find(
      (p) => p.exact && location.pathname === p.path
    );
    if (exactMatch) return exactMatch.title;
    const prefixMatch = PAGE_TITLES.find(
      (p) => !p.exact && location.pathname.startsWith(p.path)
    );
    return prefixMatch?.title || 'Student Portal';
  }, [location.pathname]);

  const filteredDrawerItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return DRAWER_MENU_ITEMS;
    return DRAWER_MENU_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [menuSearch]);

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const photoUrl = user?.photoUrl || null;
  const initials = getInitials(user);

  return (
    <div className="flex min-h-screen bg-[#F7F8FB] text-[#0B2545]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#081B33] bg-gradient-to-b from-[#081B33] to-[#0B2545] text-white md:flex md:flex-col">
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
            <p className="truncate text-[11px] font-medium text-[#E3C68A]">Student Portal</p>
          </div>
        </div>

        {/* Desktop Student Mini Profile */}
        <div className="border-b border-white/10 bg-white/5 px-4 py-3">
          <div className="flex items-center gap-3">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={user?.name}
                className="h-10 w-10 shrink-0 rounded-full border-2 border-[#C5A059] object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#C5A059] bg-[#C5A059]/20 text-xs font-bold text-[#E3C68A]">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">{user?.name}</p>
              <p className="truncate text-[11px] text-[#E3C68A]">
                Class {user?.className} — Section {user?.section}
              </p>
              <p className="truncate font-mono text-[10px] text-slate-300">
                {user?.userId || user?.rollNumber}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
          {DESKTOP_SIDEBAR_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={Boolean(end)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-r-lg px-3 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-l-4 border-[#C5A059] bg-[#C5A059]/20 text-[#E3C68A]'
                    : 'border-l-4 border-transparent text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#C5A059]/40 bg-[#C5A059]/15 px-3 py-2 text-xs font-semibold text-[#E3C68A] transition hover:bg-[#C5A059]/25"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#081B33]/60 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[82%] max-w-xs flex-col bg-white shadow-2xl">
            {/* Top Gold Profile Banner */}
            <div
              className="relative px-4 pt-6 pb-5 text-center"
              style={{
                background: 'linear-gradient(135deg, #C5A059 0%, #DEBF81 100%)',
              }}
            >
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="absolute top-3 right-3 rounded-full bg-white/30 p-1.5 text-[#0B2545] hover:bg-white/50"
                aria-label="Close Menu"
              >
                <X className="h-4 w-4" />
              </button>

              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={user?.name}
                  className="mx-auto h-20 w-20 rounded-full border-4 border-white object-cover shadow-md"
                />
              ) : (
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-[#0B2545] text-xl font-bold text-[#E3C68A] shadow-md">
                  {initials}
                </div>
              )}

              <h2 className="mt-2.5 text-sm font-bold text-[#0B2545]">{user?.name}</h2>
              <p className="font-mono text-xs font-semibold text-[#0B2545]/85">
                {user?.userId || user?.rollNumber}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#0B2545]">
                Class {user?.className} — Section {user?.section}
              </p>
            </div>

            {/* Live Search Box */}
            <div className="border-b border-[#E5E9F2] px-3 py-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Search menu..."
                  className="w-full rounded-xl bg-slate-100 py-2 pr-3 pl-9 text-xs text-[#0B2545] placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-[#C5A059]/40 focus:outline-none"
                />
              </div>
            </div>

            {/* Menu List */}
            <nav className="flex-1 divide-y divide-slate-100 overflow-y-auto px-2 py-1">
              {filteredDrawerItems.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No matching features found.
                </p>
              ) : (
                filteredDrawerItems.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-[#FAF6EC] text-[#0B2545]'
                          : 'text-[#334155] hover:bg-slate-50'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FAF6EC] text-[#85662D]">
                        <Icon className="h-4 w-4" />
                      </span>
                      {label}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </NavLink>
                ))
              )}
            </nav>

            {/* Pinned Logout Button */}
            <div className="border-t border-[#E5E9F2] p-3">
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  background: 'linear-gradient(90deg, #C5A059 0%, #E3C68A 100%)',
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold tracking-wide text-[#0B2545] shadow-md transition hover:brightness-105"
              >
                <span>LOGOUT</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Mobile + Desktop) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E5E9F2] bg-white px-4 md:h-16 md:px-6">
          <div className="flex items-center gap-3 md:hidden">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-1.5 text-[#0B2545] hover:bg-[#FAF6EC]"
              aria-label="Open Menu"
            >
              <Menu className="h-5 w-5 text-[#85662D]" />
            </button>
          </div>

          <div className="text-center md:text-left">
            <h1 className="text-sm font-bold text-[#0B2545] md:text-base">
              {currentPageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/student/notifications"
              className="relative rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/60 p-2 text-[#0B2545] hover:border-[#C5A059]"
              aria-label="Announcements"
            >
              <Bell className="h-4 w-4 text-[#85662D]" />
              {announcementsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C5A059] px-1 text-[10px] font-bold text-[#0B2545]">
                  {announcementsCount > 99 ? '99+' : announcementsCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/student/profile"
              className="hidden items-center gap-2 rounded-lg border border-[#E5E9F2] px-2.5 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC] md:inline-flex"
            >
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={user?.name}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B2545] text-[10px] font-bold text-[#E3C68A]">
                  {initials}
                </span>
              )}
              <span>{user?.firstName || user?.name}</span>
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 sm:p-6 md:pb-6">
          <Outlet />
        </main>
      </div>

      {/* Fixed Mobile Bottom Nav (Strictly 2 Tabs) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-2 border-t border-[#E5E9F2] bg-white shadow-lg md:hidden">
        <NavLink
          to="/student"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
              isActive
                ? 'border-t-2 border-[#C5A059] bg-[#FAF6EC]/70 text-[#0B2545]'
                : 'text-slate-500'
            }`
          }
        >
          <LayoutGrid className="h-5 w-5" />
          <span>Dashboard</span>
        </NavLink>

        <NavLink
          to="/student/happenings"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
              isActive
                ? 'border-t-2 border-[#C5A059] bg-[#FAF6EC]/70 text-[#0B2545]'
                : 'text-slate-500'
            }`
          }
        >
          <Newspaper className="h-5 w-5" />
          <span>Happenings</span>
        </NavLink>
      </nav>
    </div>
  );
}
