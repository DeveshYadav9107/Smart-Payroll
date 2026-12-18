import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bus,
  Calendar,
  CaretDown,
  ChalkboardTeacher,
  ChatsCircle,
  CurrencyInr,
  GearSix,
  GraduationCap,
  List,
  LockKey,
  Newspaper,
  SignOut,
  SquaresFour,
  UserCheck,
  Wallet,
  X,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import { adminApi } from '../api/adminApi.js';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: SquaresFour, end: true },
  { to: '/admin/students', label: 'Students & Roster', icon: GraduationCap },
  { to: '/admin/teachers', label: 'Teachers & Subjects', icon: ChalkboardTeacher },
  { to: '/admin/academics', label: 'Academics & Timetable', icon: Calendar },
  { to: '/admin/fees', label: 'Fees & Payments', icon: CurrencyInr },
  { to: '/admin/facilities', label: 'Transport & Scholarships', icon: Bus },
  { to: '/admin/payroll', label: 'Staff Payroll', icon: Wallet },
  { to: '/admin/feed', label: 'Campus Feed', icon: Newspaper },
  { to: '/admin/support', label: 'Helpdesk Chat', icon: ChatsCircle, badgeKey: 'openTickets' },
  { to: '/admin/authorities', label: 'Authorities', icon: UserCheck },
];

const EXTRA_ROUTE_TITLES = [
  { prefix: '/admin/settings', label: 'School Settings' },
  { prefix: '/admin/change-password', label: 'Change Password' },
];

function getInitials(name) {
  return String(name || 'AD')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function AdminPortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [pendingMenuOpen, setPendingMenuOpen] = useState(false);
  const [summaryMeta, setSummaryMeta] = useState({
    academicYear: '',
    pendingApprovalsCount: 0,
    pendingSummary: {
      feeVerifications: 0,
      scholarshipCancellations: 0,
      studentLeaves: 0,
      staffLeaves: 0,
      openTickets: 0,
    },
  });

  const profileMenuRef = useRef(null);
  const pendingMenuRef = useRef(null);

  const loadHeaderSummary = useCallback(async () => {
    try {
      const res = await adminApi.getDashboard();
      const d = res.data || {};
      setSummaryMeta({
        academicYear: d.schoolInfo?.academicYear || '',
        pendingApprovalsCount: d.kpis?.pendingApprovalsCount ?? 0,
        pendingSummary: d.pendingSummary || {
          feeVerifications: 0,
          scholarshipCancellations: 0,
          studentLeaves: 0,
          staffLeaves: 0,
          openTickets: 0,
        },
      });
    } catch (_err) {
      // Header summary is non-blocking
    }
  }, []);

  useEffect(() => {
    loadHeaderSummary();
  }, [loadHeaderSummary, location.pathname]);

  useEffect(() => {
    setDrawerOpen(false);
    setProfileMenuOpen(false);
    setPendingMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!profileMenuOpen && !pendingMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
      if (pendingMenuRef.current && !pendingMenuRef.current.contains(e.target)) {
        setPendingMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
        setPendingMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen, pendingMenuOpen]);

  const currentSectionTitle = useMemo(() => {
    const exact = ADMIN_NAV_ITEMS.find((i) => i.end && location.pathname === i.to);
    if (exact) return exact.label;
    const extra = EXTRA_ROUTE_TITLES.find((i) => location.pathname.startsWith(i.prefix));
    if (extra) return extra.label;
    return (
      ADMIN_NAV_ITEMS.find((i) => !i.end && location.pathname.startsWith(i.to))?.label ||
      'Dashboard'
    );
  }, [location.pathname]);

  const todayDisplay = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    []
  );

  const handleLogout = async () => {
    setDrawerOpen(false);
    setProfileMenuOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const renderSidebarLinks = (onClickItem, variant = 'desktop') =>
    ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon, end, badgeKey }) => {
      const badgeCount = badgeKey ? summaryMeta.pendingSummary?.[badgeKey] || 0 : 0;
      return (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onClickItem}
          className={({ isActive }) =>
            variant === 'desktop'
              ? `flex items-center justify-between gap-2 rounded-r-lg border-l-2 px-3 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-[#C89B3C] bg-[#C89B3C]/15 text-[#E8CA7A]'
                    : 'border-transparent text-[#CBD5E1] hover:bg-white/8 hover:text-white'
                }`
              : `flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border border-[#E6D5A9] bg-[#FBF6EA] font-semibold text-[#0A2240]'
                    : 'text-[#334155] hover:bg-[#FAF9F6] hover:text-[#0A2240]'
                }`
          }
        >
          {({ isActive }) => (
            <>
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    variant === 'mobile'
                      ? isActive
                        ? 'text-[#8C6A22]'
                        : 'text-[#64748B]'
                      : ''
                  }`}
                  weight={isActive ? 'duotone' : 'regular'}
                />
                <span className="truncate">{label}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  className={`font-tabular shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    variant === 'desktop'
                      ? 'bg-[#C89B3C] text-[#0A2240]'
                      : 'bg-[#0A2240] text-[#E8CA7A]'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </>
          )}
        </NavLink>
      );
    });

  const pendingQueueItems = [
    {
      label: 'Fee Proof Verifications',
      count: summaryMeta.pendingSummary?.feeVerifications || 0,
      to: '/admin/fees?tab=verifications',
    },
    {
      label: 'Scholarship Cancellations',
      count: summaryMeta.pendingSummary?.scholarshipCancellations || 0,
      to: '/admin/facilities?tab=scholarships',
    },
    {
      label: 'Student Leaves',
      count: summaryMeta.pendingSummary?.studentLeaves || 0,
      to: '/admin/students?tab=leaves',
    },
    {
      label: 'Staff Leaves',
      count: summaryMeta.pendingSummary?.staffLeaves || 0,
      to: '/admin/teachers?tab=leaves',
    },
    {
      label: 'Open Support Tickets',
      count: summaryMeta.pendingSummary?.openTickets || 0,
      to: '/admin/support',
    },
  ];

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
            <p className="font-heading truncate text-xs font-bold tracking-[0.05em] uppercase text-[#E8CA7A]">
              RMS World School
            </p>
            <p className="truncate text-[11px] font-medium text-slate-300">
              Admin Command Center
            </p>
          </div>
        </div>

        <nav
          data-lenis-prevent
          className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2.5 py-3.5"
        >
          {renderSidebarLinks(undefined, 'desktop')}
        </nav>

        <div className="shrink-0 border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
          <p className="truncate font-medium text-slate-200">{user?.name || 'Administrator'}</p>
          <p className="font-tabular truncate text-[10px] text-[#E8CA7A]">
            {summaryMeta.academicYear
              ? `Session ${summaryMeta.academicYear}`
              : 'Institution ERP'}
          </p>
        </div>
      </aside>

      {/* Main Column — Window remains single Lenis scroll root */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Sticky Top Header Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#E6E8EC] bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] text-[#0A2240] lg:hidden"
              aria-label="Open navigation"
            >
              <List className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="font-heading truncate text-sm font-bold text-[#0A2240]">
                {currentSectionTitle}
              </p>
              <p className="truncate text-[11px] text-[#64748B]">
                RMS Portal / Admin
                {summaryMeta.academicYear ? ` • ${summaryMeta.academicYear}` : ''}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="font-tabular hidden rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-medium text-[#334155] md:inline-flex">
              {todayDisplay}
            </span>

            {/* Pending Approvals Notification Bell */}
            <div className="relative" ref={pendingMenuRef}>
              <button
                type="button"
                onClick={() => setPendingMenuOpen((v) => !v)}
                aria-expanded={pendingMenuOpen}
                title="Pending Approvals Queue"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] text-[#0A2240] transition-colors hover:border-[#C89B3C]"
              >
                <Bell className="h-4 w-4" weight="duotone" />
                {summaryMeta.pendingApprovalsCount > 0 && (
                  <span className="font-tabular absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C89B3C] px-1 text-[10px] font-bold text-[#0A2240]">
                    {summaryMeta.pendingApprovalsCount}
                  </span>
                )}
              </button>

              {pendingMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[#E6E8EC] bg-white py-2 shadow-[0_12px_32px_rgba(10,34,64,0.12)]">
                  <div className="flex items-center justify-between border-b border-[#F1F3F6] px-3.5 pb-2">
                    <p className="font-heading text-xs font-bold text-[#0A2240]">
                      Pending Approvals
                    </p>
                    <span className="font-tabular rounded-full bg-[#FBF6EA] px-2 py-0.5 text-[10px] font-bold text-[#8C6A22]">
                      {summaryMeta.pendingApprovalsCount} open
                    </span>
                  </div>
                  <div className="divide-y divide-[#F1F3F6]">
                    {pendingQueueItems.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setPendingMenuOpen(false);
                          navigate(item.to);
                        }}
                        className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition-colors hover:bg-[#FAF9F6]"
                      >
                        <span className="font-medium text-[#334155]">{item.label}</span>
                        <span
                          className={`font-tabular rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            item.count > 0
                              ? 'bg-[#FFFBEB] text-[#B45309]'
                              : 'bg-[#FAF9F6] text-[#94A3B8]'
                          }`}
                        >
                          {item.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Top-Right Admin Profile Avatar Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-xl border border-[#E6E8EC] bg-white px-2.5 py-1.5 text-left transition-colors hover:border-[#C89B3C]"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C89B3C] bg-[#0A2240] text-[10px] font-bold text-[#E8CA7A]">
                  {getInitials(user?.name)}
                </div>
                <div className="hidden min-w-0 max-w-[140px] sm:block">
                  <p className="truncate text-xs font-semibold text-[#0A2240]">
                    {user?.name || 'Administrator'}
                  </p>
                  <p className="truncate text-[10px] text-[#64748B]">ADMIN</p>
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
                    <p className="truncate text-xs font-bold text-[#0A2240]">
                      {user?.name || 'Administrator'}
                    </p>
                    <p className="font-tabular truncate text-[11px] text-[#8C6A22]">
                      {user?.email || user?.userId}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/admin/settings');
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#0A2240] transition-colors hover:bg-[#FAF9F6]"
                  >
                    <GearSix className="h-4 w-4 text-[#0A2240]" weight="duotone" />
                    <span>School Settings</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/admin/change-password');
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

        {/* Mobile Drawer Sidebar (< lg) */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#081A33]/65 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white text-[#0A2240] shadow-2xl">
              <div className="border-b border-[#E6D5A9] bg-gradient-to-b from-[#DFB963]/35 to-[#FBF6EA] px-4 py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <img
                      src="/rms-logo.png"
                      alt="RMS World School"
                      className="h-11 w-11 rounded-lg border border-[#E6D5A9] bg-white object-contain p-1"
                    />
                    <div className="min-w-0">
                      <p className="font-heading truncate text-sm font-bold text-[#0A2240]">
                        {user?.name || 'Administrator'}
                      </p>
                      <p className="font-tabular truncate text-[11px] font-semibold text-[#8C6A22]">
                        {user?.email || user?.userId}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="rounded-lg p-1 text-[#0A2240] hover:bg-white/60"
                    aria-label="Close navigation"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <nav
                data-lenis-prevent
                className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2.5 py-3"
              >
                {renderSidebarLinks(() => setDrawerOpen(false), 'mobile')}

                <div className="my-2 border-t border-[#E6E8EC] pt-2">
                  <NavLink
                    to="/admin/settings"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#334155] hover:bg-[#FAF9F6]"
                  >
                    <GearSix className="h-4 w-4 text-[#64748B]" />
                    <span>School Settings</span>
                  </NavLink>
                  <NavLink
                    to="/admin/change-password"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#334155] hover:bg-[#FAF9F6]"
                  >
                    <LockKey className="h-4 w-4 text-[#64748B]" />
                    <span>Change Password</span>
                  </NavLink>
                </div>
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

        {/* Main View */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:py-6">
          <Outlet context={{ refreshHeaderSummary: loadHeaderSummary }} />
        </main>
      </div>
    </div>
  );
}
