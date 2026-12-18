import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  Bus,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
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
  UserCheck,
  X,
} from 'lucide-react';
import { authApi, extractApiError } from '../api/authApi.js';
import { studentApi } from '../api/studentApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ModalShell } from '../components/ModalShell.jsx';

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

const DESKTOP_SECTIONS = [
  { id: 'sec-top', label: 'Overview & Quick Links', icon: LayoutGrid },
  { id: 'sec-feed', label: 'Happenings & Announce', icon: Newspaper },
  { id: 'sec-academics', label: 'Marks & Attendance', icon: ClipboardCheck },
  { id: 'sec-finance', label: 'Fee & Statements', icon: FileSpreadsheet },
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
  const { user, logout, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [announcementsCount, setAnnouncementsCount] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState('sec-top');

  // Desktop Utility Modals: My Profile & Change Password
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [profileForm, setProfileForm] = useState({ phone: '', address: '', guardianPhone: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profilePhotoUploading, setProfilePhotoUploading] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [pwShow, setPwShow] = useState({ old: false, new: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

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

  // Listen for Quick Link modal events from StudentSinglePagePortal
  useEffect(() => {
    const handler = (e) => {
      const target = e?.detail?.modal;
      if (target === 'change-password') {
        setPwForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
        setPwMsg('');
        setPwErr('');
        setPwModalOpen(true);
      } else if (target === 'profile') {
        openProfileModal();
      }
    };
    window.addEventListener('rms-student-modal', handler);
    return () => window.removeEventListener('rms-student-modal', handler);
  });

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
        rootMargin: '-18% 0px -65% 0px',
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
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openProfileModal = async () => {
    setProfileModalOpen(true);
    setProfileMsg('');
    setProfileErr('');
    try {
      const res = await studentApi.getProfile();
      const p = res.data?.profile;
      setProfileData(p || null);
      if (p) {
        setProfileForm({
          phone: p.phone || '',
          address: p.address || '',
          guardianPhone: p.guardianPhone || '',
        });
      }
    } catch (err) {
      setProfileErr(extractApiError(err, 'Failed to load profile.'));
    }
  };

  const handleSaveProfileModal = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg('');
    setProfileErr('');
    try {
      const res = await studentApi.updateProfile(profileForm);
      setProfileData(res.data?.profile || profileData);
      setProfileMsg(res.message || 'Contact info updated.');
    } catch (err) {
      setProfileErr(extractApiError(err, 'Unable to update contact details.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleProfilePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfilePhotoUploading(true);
    setProfileMsg('');
    setProfileErr('');
    try {
      const res = await studentApi.uploadPhoto(file);
      if (res.data?.profile) setProfileData(res.data.profile);
      await refreshProfile();
      setProfileMsg(res.message || 'Profile photo updated.');
    } catch (err) {
      setProfileErr(extractApiError(err, 'Failed to upload profile photo.'));
    } finally {
      setProfilePhotoUploading(false);
      e.target.value = '';
    }
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr('New password and confirm password do not match.');
      return;
    }
    setPwSaving(true);
    try {
      const res = await authApi.changePassword(pwForm);
      setPwMsg(res.message || 'Password changed successfully.');
      setPwForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwErr(extractApiError(err, 'Unable to change password.'));
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const photoUrl = user?.photoUrl || null;
  const initials = getInitials(user);

  return (
    <div className="flex min-h-screen bg-[#F7F8FB] text-[#0B2545]">
      {/* Desktop Sticky Left Navy Sidebar (lg and above) */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col border-r border-[#081B33] bg-gradient-to-b from-[#081B33] to-[#0B2545] text-white">
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4">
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
        <div className="shrink-0 border-b border-white/10 bg-white/5 px-4 py-3">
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

        {/* Smooth-Scroll Section Anchors */}
        <nav className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
          <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Portal Sections
          </p>
          {DESKTOP_SECTIONS.map(({ id, label, icon: Icon }) => {
            const isActive = location.pathname === '/student' && activeSectionId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleDesktopSectionClick(id)}
                className={`flex w-full items-center gap-2.5 rounded-r-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-l-4 border-[#C5A059] bg-[#C5A059]/20 text-[#E3C68A]'
                    : 'border-l-4 border-transparent text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Utility Actions (Profile Modal, Change Password Modal, Logout) */}
        <div className="shrink-0 space-y-1.5 border-t border-white/10 p-3">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={openProfileModal}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2 py-2 text-[11px] font-medium text-[#CBD5E1] transition hover:bg-white/15 hover:text-white"
            >
              <User className="h-3.5 w-3.5 text-[#E3C68A]" />
              <span>Profile</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPwForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
                setPwMsg('');
                setPwErr('');
                setPwModalOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2 py-2 text-[11px] font-medium text-[#CBD5E1] transition hover:bg-white/15 hover:text-white"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#E3C68A]" />
              <span>Password</span>
            </button>
          </div>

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

      {/* Mobile & Tablet Slide-Out Drawer (< lg) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#081B33]/60 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[82%] max-w-xs flex-col bg-white shadow-2xl">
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

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E5E9F2] bg-white px-4 lg:h-16 lg:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-1.5 text-[#0B2545] hover:bg-[#FAF6EC]"
              aria-label="Open Menu"
            >
              <Menu className="h-5 w-5 text-[#85662D]" />
            </button>
          </div>

          <div className="text-center lg:text-left">
            <h1 className="text-sm font-bold text-[#0B2545] lg:text-base">
              {location.pathname === '/student' ? 'Student ERP Portal' : currentPageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 1024) {
                  handleDesktopSectionClick('sec-feed');
                } else {
                  navigate('/student/notifications');
                }
              }}
              className="relative rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/60 p-2 text-[#0B2545] hover:border-[#C5A059]"
              aria-label="Announcements"
            >
              <Bell className="h-4 w-4 text-[#85662D]" />
              {announcementsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C5A059] px-1 text-[10px] font-bold text-[#0B2545]">
                  {announcementsCount > 99 ? '99+' : announcementsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openProfileModal}
              className="hidden items-center gap-2 rounded-lg border border-[#E5E9F2] px-2.5 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC] lg:inline-flex"
            >
              {photoUrl ? (
                <img src={photoUrl} alt={user?.name} className="h-6 w-6 rounded-full object-cover" />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B2545] text-[10px] font-bold text-[#E3C68A]">
                  {initials}
                </span>
              )}
              <span>{user?.firstName || user?.name}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 sm:p-6 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Fixed Mobile Bottom Nav (Strictly 2 Tabs on < lg) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-2 border-t border-[#E5E9F2] bg-white shadow-lg lg:hidden">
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

      {/* Desktop In-Place My Profile Modal */}
      <ModalShell
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="My Profile"
        subtitle="Manage profile photo and contact information"
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          {profileErr && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {profileErr}
            </div>
          )}
          {profileMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{profileMsg}</span>
            </div>
          )}

          <div className="flex items-center gap-4 rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/60 p-3.5">
            {profileData?.photoUrl || photoUrl ? (
              <img
                src={profileData?.photoUrl || photoUrl}
                alt={user?.name}
                className="h-16 w-16 rounded-full border-2 border-[#C5A059] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#C5A059] bg-[#0B2545] text-base font-bold text-[#E3C68A]">
                {initials}
              </div>
            )}
            <div className="text-xs">
              <p className="font-bold text-[#0B2545]">
                {profileData ? `${profileData.firstName} ${profileData.lastName}` : user?.name}
              </p>
              <p className="text-slate-600">
                Class {user?.className} — Section {user?.section} • Roll #{user?.rollNumber}
              </p>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C5A059] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B2545] hover:bg-[#FAF6EC]">
                <Camera className="h-3.5 w-3.5 text-[#85662D]" />
                <span>{profilePhotoUploading ? 'Uploading...' : 'Upload Photo (max 3 MB)'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={profilePhotoUploading}
                  onChange={handleProfilePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <form onSubmit={handleSaveProfileModal} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Student Phone
              </label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Guardian Phone
              </label>
              <input
                type="text"
                value={profileForm.guardianPhone}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, guardianPhone: e.target.value }))
                }
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Address</label>
              <textarea
                rows={2}
                value={profileForm.address}
                onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={profileSaving}
                className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
              >
                {profileSaving ? 'Saving...' : 'Save Contact'}
              </button>
            </div>
          </form>
        </div>
      </ModalShell>

      {/* Desktop In-Place Change Password Modal */}
      <ModalShell
        isOpen={pwModalOpen}
        onClose={() => setPwModalOpen(false)}
        title="Change Password"
        subtitle="Min 8 chars with uppercase, lowercase, number, and symbol"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleChangePasswordSubmit} className="space-y-3.5">
          {pwErr && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {pwErr}
            </div>
          )}
          {pwMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {pwMsg}
            </div>
          )}

          {[
            { key: 'oldPassword', showKey: 'old', label: 'Old Password *' },
            { key: 'newPassword', showKey: 'new', label: 'New Password *' },
            { key: 'confirmPassword', showKey: 'confirm', label: 'Confirm New Password *' },
          ].map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">{f.label}</label>
              <div className="relative">
                <input
                  type={pwShow[f.showKey] ? 'text' : 'password'}
                  required
                  value={pwForm[f.key]}
                  onChange={(e) => setPwForm((p) => ({ ...p, [f.key]: e.target.value }))}
                  className="w-full rounded-lg border border-[#E5E9F2] py-2 pr-9 pl-3 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setPwShow((p) => ({ ...p, [f.showKey]: !p[f.showKey] }))}
                  className="absolute top-2.5 right-2.5 text-slate-400"
                >
                  {pwShow[f.showKey] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ))}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setPwModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={pwSaving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
