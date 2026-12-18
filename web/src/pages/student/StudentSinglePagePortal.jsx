import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  ArrowSquareOut,
  ArrowsClockwise,
  Bell,
  BookOpen,
  Buildings,
  Bus,
  Calendar,
  CaretLeft,
  CaretRight,
  ChatCircleText,
  ClipboardText,
  Clock,
  CreditCard,
  CurrencyInr,
  DownloadSimple,
  Envelope,
  FileText,
  GraduationCap,
  Key,
  LockKey,
  MapPin,
  Newspaper,
  Phone,
  PlayCircle,
  Plus,
  Prohibit,
  PushPin,
  Question,
  Receipt,
  Trash,
  Trophy,
  UserCheck,
} from '@phosphor-icons/react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSmoothScroll } from '../../context/SmoothScrollContext.jsx';
import { DashboardBlock } from '../../components/DashboardBlock.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { StudentPayFeeModal } from '../../components/StudentPayFeeModal.jsx';
import { StudentFeeReceiptModal } from '../../components/StudentFeeReceiptModal.jsx';
import { ScholarshipApplyModal } from '../../components/ScholarshipApplyModal.jsx';
import { ScholarshipCancelModal } from '../../components/ScholarshipCancelModal.jsx';
import { TicketChatModal } from '../../components/TicketChatModal.jsx';

const DAYS = [
  { key: 'MONDAY', short: 'Mon' },
  { key: 'TUESDAY', short: 'Tue' },
  { key: 'WEDNESDAY', short: 'Wed' },
  { key: 'THURSDAY', short: 'Thu' },
  { key: 'FRIDAY', short: 'Fri' },
  { key: 'SATURDAY', short: 'Sat' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

function formatDate(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function triggerBlobDownload(response, fallbackFilename) {
  const disposition = response.headers?.['content-disposition'] || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

function getYoutubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith('/embed/')) return url;
    }
  } catch {
    return null;
  }
  return null;
}

function initialsOf(name) {
  return String(name || 'R')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function attendanceRowStyle(status) {
  if (status === 'PRESENT') {
    return {
      row: 'bg-emerald-50 border-l-4 border-emerald-500 text-emerald-900',
      badge: 'bg-emerald-600 text-white',
      label: 'Present',
    };
  }
  if (status === 'ABSENT') {
    return {
      row: 'bg-red-50 border-l-4 border-red-500 text-red-900',
      badge: 'bg-red-600 text-white',
      label: 'Absent',
    };
  }
  if (status === 'ON_LEAVE') {
    return {
      row: 'bg-amber-50 border-l-4 border-amber-500 text-amber-900',
      badge: 'bg-amber-600 text-white',
      label: 'On Leave',
    };
  }
  if (status === 'HALF_DAY') {
    return {
      row: 'bg-sky-50 border-l-4 border-sky-500 text-sky-900',
      badge: 'bg-sky-600 text-white',
      label: 'Half Day',
    };
  }
  return {
    row: 'bg-slate-50 border-l-4 border-slate-400 text-slate-800',
    badge: 'bg-slate-600 text-white',
    label: status || 'Holiday',
  };
}

export function StudentSinglePagePortal() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { scrollToSection: rawScrollToSection, resizeScroll } = useSmoothScroll();
  const outletCtx = useOutletContext() || {};
  const trackedScrollToSection = outletCtx.scrollToSection || rawScrollToSection;
  const searchQuery = (outletCtx.searchQuery || '').trim().toLowerCase();
  const directoryScrollRef = useRef(null);

  const now = new Date();
  const defaultDayKey =
    DAYS.find((d, idx) => idx + 1 === now.getUTCDay())?.key || 'MONDAY';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Consolidated dashboard datasets
  const [dashboard, setDashboard] = useState(null);
  const [happenings, setHappenings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [marksData, setMarksData] = useState({ marks: [], overallSummary: {} });
  const [resultsData, setResultsData] = useState(null);
  const [examsData, setExamsData] = useState({ schedules: [] });
  const [feesData, setFeesData] = useState({ records: [], payments: [], summary: {} });
  const [statementsData, setStatementsData] = useState({ statements: [], liveSummary: null });
  const [transportData, setTransportData] = useState({ routes: [], allocation: null });
  const [scholarshipData, setScholarshipData] = useState({
    schemes: [],
    myScholarships: [],
    totalScholarshipSaved: 0,
  });
  const [timetableData, setTimetableData] = useState({ slots: [] });
  const [leaves, setLeaves] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [directoryData, setDirectoryData] = useState({ authorities: [], myTeachers: [] });

  // Monthly Attendance state inside Attendance block
  const [attMonth, setAttMonth] = useState(String(now.getUTCMonth() + 1));
  const [attYear] = useState(String(now.getUTCFullYear()));
  const [attRecords, setAttRecords] = useState([]);
  const [attSummary, setAttSummary] = useState({});

  // Interactive Block States
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [marksExamFilter, setMarksExamFilter] = useState('');
  const [examsMode, setExamsMode] = useState('datesheet'); // 'datesheet' | 'results'
  const [financeTab, setFinanceTab] = useState('records'); // 'records' | 'payments' | 'statements'
  const [timetableDay, setTimetableDay] = useState(defaultDayKey);
  const [directoryFilter, setDirectoryFilter] = useState('ALL'); // 'ALL' | 'AUTHORITIES' | 'TEACHERS'

  // Modals & Action States
  const [previewHappening, setPreviewHappening] = useState(null);
  const [payFeeTarget, setPayFeeTarget] = useState(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState('');

  // Transport Opt-In modal
  const [transportModalOpen, setTransportModalOpen] = useState(false);
  const [optInForm, setOptInForm] = useState({
    routeId: '',
    stopId: '',
    billingCycle: 'MONTHLY',
  });
  const [savingTransport, setSavingTransport] = useState(false);
  const [transportError, setTransportError] = useState('');

  // Scholarship apply & cancellation modals
  const [applyScholarshipTarget, setApplyScholarshipTarget] = useState(null);
  const [cancelScholarshipTarget, setCancelScholarshipTarget] = useState(null);

  // Leave Modal
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ fromDate: '', toDate: '', reason: '' });
  const [savingLeave, setSavingLeave] = useState(false);
  const [leaveError, setLeaveError] = useState('');

  // Support / Contact Ticket Modal & Threaded Chat
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: 'ACADEMIC',
    message: '',
  });
  const [savingTicket, setSavingTicket] = useState(false);
  const [ticketError, setTicketError] = useState('');
  const [chatTicketTarget, setChatTicketTarget] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const results = await Promise.all([
        studentApi.getDashboard(),
        studentApi.listHappenings(),
        studentApi.listNotifications(),
        studentApi.getMyMarks(),
        studentApi.getResults(),
        studentApi.getExams(),
        studentApi.listFees(),
        studentApi.listFeeStatements(),
        studentApi.getTransportRoutes(),
        studentApi.getScholarships(),
        studentApi.getTimetable(),
        studentApi.listLeaves(),
        studentApi.listSupportTickets(),
        studentApi.getDirectory(),
      ]);

      setDashboard(results[0].data || null);
      setHappenings(results[1].data?.happenings || []);
      setNotifications(results[2].data?.notifications || []);
      setMarksData(results[3].data || { marks: [], overallSummary: {} });
      setResultsData(results[4].data || null);
      setExamsData(results[5].data || { schedules: [] });
      setFeesData(results[6].data || { records: [], payments: [], summary: {} });
      setStatementsData(results[7].data || { statements: [], liveSummary: null });
      const tData = results[8].data || { routes: [], allocation: null };
      setTransportData(tData);
      setScholarshipData(
        results[9].data || { schemes: [], myScholarships: [], totalScholarshipSaved: 0 }
      );
      setTimetableData(results[10].data || { slots: [] });
      setLeaves(results[11].data?.leaves || []);
      setTickets(results[12].data?.tickets || []);
      setDirectoryData(results[13].data || { authorities: [], myTeachers: [] });

      if (tData.routes?.length > 0) {
        const firstRoute = tData.routes[0];
        setOptInForm((prev) => ({
          routeId: prev.routeId || firstRoute.id,
          stopId: prev.stopId || firstRoute.stops?.[0]?.id || '',
          billingCycle: prev.billingCycle || 'MONTHLY',
        }));
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load desktop student portal data.'));
    } finally {
      setLoading(false);
      window.requestAnimationFrame(() => resizeScroll?.());
    }
  }, [resizeScroll]);

  const loadAttendance = useCallback(async () => {
    try {
      const res = await studentApi.getAttendance({
        ...(attMonth ? { month: Number(attMonth) } : {}),
        ...(attYear ? { year: Number(attYear) } : {}),
      });
      setAttRecords(res.data?.records || []);
      setAttSummary(res.data?.summary || {});
    } catch {
      // Non-fatal
    }
  }, [attMonth, attYear]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  // Spotlight slides from Happenings (or fallback campus hero slide)
  const spotlightSlides = useMemo(() => {
    const mediaSlides = happenings.filter(
      (h) => (h.mediaType === 'IMAGE' && h.mediaUrl) || h.mediaType === 'VIDEO'
    );
    if (mediaSlides.length > 0) {
      return mediaSlides.map((h) => ({
        id: h.id,
        title: h.title,
        caption: h.description,
        category: h.category,
        mediaType: h.mediaType,
        mediaUrl: h.mediaUrl,
        externalMediaUrl: h.externalMediaUrl,
        raw: h,
      }));
    }
    return [
      {
        id: 'default-campus',
        title: 'RMS World School — Rewari, Sulkha & Dharuhera',
        caption:
          'We Prepare Students For Life, Not Just For Tests. CBSE Affiliated (Aff. No. 530672).',
        category: 'CAMPUS',
        mediaType: 'IMAGE',
        mediaUrl: '/rms-hero.jpg',
      },
    ];
  }, [happenings]);

  useEffect(() => {
    if (spotlightSlides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [spotlightSlides.length]);

  const activeSlide = spotlightSlides[spotlightIndex % spotlightSlides.length] || spotlightSlides[0];

  const scrollToBlock = (id) => {
    trackedScrollToSection(id, -88);
  };

  const openContactTicketModal = ({ subject = '', category = 'ACADEMIC' } = {}) => {
    setTicketForm({ subject, category, message: '' });
    setTicketError('');
    setTicketModalOpen(true);
  };

  const handleDownloadLivePdf = async () => {
    setDownloadingPdf('live');
    setError('');
    try {
      const res = await studentApi.downloadLiveFeeStatementBlob();
      triggerBlobDownload(res, `RMS_Consolidated_Fee_Statement_${user?.rollNumber || 'Student'}.pdf`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to download PDF fee statement.'));
    } finally {
      setDownloadingPdf('');
    }
  };

  const handleDownloadIssuedPdf = async (stmt) => {
    setDownloadingPdf(stmt.id);
    setError('');
    try {
      const res = await studentApi.downloadFeeStatementBlob(stmt.id);
      triggerBlobDownload(res, `RMS_Fee_Statement_${stmt.statementNumber}.pdf`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to download fee statement PDF.'));
    } finally {
      setDownloadingPdf('');
    }
  };

  const handleDownloadSingleFeePdf = async (record) => {
    setDownloadingPdf(`rec-${record.id}`);
    setError('');
    try {
      const res = await studentApi.downloadSingleFeeStatementBlob(record.id);
      const safeTitle = String(record.feeTitle || 'Fee').replace(/[^a-zA-Z0-9_-]/g, '_');
      triggerBlobDownload(res, `RMS_Fee_Statement_${safeTitle}.pdf`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to download individual fee statement PDF.'));
    } finally {
      setDownloadingPdf('');
    }
  };

  const handleOpenReceipt = async (paymentId) => {
    setReceiptModalOpen(true);
    setReceiptData(null);
    setReceiptError('');
    setReceiptLoading(true);
    try {
      const res = await studentApi.getFeeReceipt(paymentId);
      setReceiptData(res.data || null);
    } catch (err) {
      setReceiptError(extractApiError(err, 'Failed to load payment receipt.'));
    } finally {
      setReceiptLoading(false);
    }
  };

  const handleOptInTransport = async (e) => {
    e.preventDefault();
    setSavingTransport(true);
    setTransportError('');
    try {
      const res = await studentApi.optInTransport(optInForm);
      setTransportModalOpen(false);
      setNotice(res.message || 'Transport enrolled and synced to Fee Management.');
      await loadAll();
    } catch (err) {
      setTransportError(extractApiError(err, 'Failed to enroll in transport.'));
    } finally {
      setSavingTransport(false);
    }
  };

  const handleOptOutTransport = async () => {
    if (!window.confirm('Cancel school bus transport enrollment?')) return;
    setError('');
    try {
      const res = await studentApi.optOutTransport();
      setNotice(res.message || 'Transport enrollment cancelled.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Unable to cancel transport enrollment.'));
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    setSavingLeave(true);
    setLeaveError('');
    try {
      const res = await studentApi.applyLeave(leaveForm);
      setLeaveModalOpen(false);
      setLeaveForm({ fromDate: '', toDate: '', reason: '' });
      setNotice(res.message || 'Leave application submitted.');
      await loadAll();
    } catch (err) {
      setLeaveError(extractApiError(err, 'Failed to submit leave application.'));
    } finally {
      setSavingLeave(false);
    }
  };

  const handleCancelLeave = async (id) => {
    if (!window.confirm('Cancel this pending leave application?')) return;
    try {
      await studentApi.cancelLeave(id);
      setNotice('Leave application cancelled.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Unable to cancel leave.'));
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setSavingTicket(true);
    setTicketError('');
    try {
      const res = await studentApi.createSupportTicket(ticketForm);
      setTicketModalOpen(false);
      setTicketForm({ subject: '', category: 'ACADEMIC', message: '' });
      setNotice(res.message || 'Query / support ticket raised.');
      await loadAll();
    } catch (err) {
      setTicketError(extractApiError(err, 'Failed to submit support ticket.'));
    } finally {
      setSavingTicket(false);
    }
  };

  // Computed filters
  const marksList = marksData.marks || [];
  const examNames = useMemo(
    () => Array.from(new Set(marksList.map((m) => m.examName))),
    [marksList]
  );
  const filteredMarks = useMemo(
    () => (marksExamFilter ? marksList.filter((m) => m.examName === marksExamFilter) : marksList),
    [marksList, marksExamFilter]
  );

  const unpaidFeeRecords = (feesData.records || []).filter((r) => Number(r.pendingAmount || 0) > 0);
  const firstUnpaidFee = unpaidFeeRecords[0] || null;
  const upcomingSchedules = useMemo(() => {
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    return (examsData.schedules || []).filter((s) => new Date(s.examDate) >= todayStart);
  }, [examsData.schedules]);

  const daySlots = useMemo(
    () =>
      (timetableData.slots || [])
        .filter((s) => s.dayOfWeek === timetableDay)
        .sort((a, b) => a.periodNumber - b.periodNumber),
    [timetableData.slots, timetableDay]
  );

  const appliedScholarshipMap = useMemo(
    () => new Map((scholarshipData.myScholarships || []).map((s) => [s.schemeId, s])),
    [scholarshipData.myScholarships]
  );

  // Combined Authority & My Teachers Cards
  const directoryCards = useMemo(() => {
    const authCards = (directoryData.authorities || []).map((a) => ({
      key: `auth-${a.id}`,
      group: 'AUTHORITIES',
      name: a.name,
      roleBanner: a.roleBadge,
      designation: a.designation,
      detailLine: a.department || a.officeHours || 'School Administration',
      email: a.email,
      phone: a.phone,
      officeHours: a.officeHours,
      photoUrl: a.photoUrl,
    }));
    const teacherCards = (directoryData.myTeachers || []).map((t) => ({
      key: `teacher-${t.employeeId}`,
      group: 'TEACHERS',
      name: t.name,
      roleBanner: `${(t.subjects || [])[0] || 'SUBJECT'} TEACHER`,
      designation: t.designation || 'Faculty',
      detailLine: `Teaches: ${(t.subjects || []).join(', ')} (${directoryData.className}-${directoryData.section})`,
      email: t.email,
      phone: t.phone,
      officeHours: t.departmentName,
      photoUrl: t.photoUrl,
    }));

    if (directoryFilter === 'AUTHORITIES') return authCards;
    if (directoryFilter === 'TEACHERS') return teacherCards;
    return [...authCards, ...teacherCards];
  }, [directoryData, directoryFilter]);

  const quickLinks = [
    {
      label: 'Pay Online',
      icon: CreditCard,
      badge: feesData.summary?.totalPending > 0 ? formatInr(feesData.summary.totalPending) : null,
      onClick: () => (firstUnpaidFee ? setPayFeeTarget(firstUnpaidFee) : scrollToBlock('sec-finance')),
    },
    {
      label: downloadingPdf === 'live' ? 'Generating PDF...' : 'Fee Statement PDF',
      icon: DownloadSimple,
      badge: null,
      onClick: handleDownloadLivePdf,
    },
    {
      label: 'Exam Datesheet',
      icon: Calendar,
      badge: String(upcomingSchedules.length),
      onClick: () => {
        setExamsMode('datesheet');
        scrollToBlock('sec-exams');
      },
    },
    {
      label: 'View Subject Marks',
      icon: ClipboardText,
      badge: String(marksList.length),
      onClick: () => scrollToBlock('sec-academics'),
    },
    {
      label: 'School Transport',
      icon: Bus,
      badge: transportData.allocation?.status === 'ACTIVE' ? 'Enrolled' : null,
      onClick: () => setTransportModalOpen(true),
    },
    {
      label: 'Scholarships',
      icon: Trophy,
      badge:
        Number(scholarshipData.totalScholarshipSaved || 0) > 0
          ? `-${formatInr(scholarshipData.totalScholarshipSaved)}`
          : String((scholarshipData.schemes || []).length),
      onClick: () => scrollToBlock('sec-facilities'),
    },
    {
      label: 'Apply Leave',
      icon: FileText,
      badge: null,
      onClick: () => {
        setLeaveError('');
        setLeaveModalOpen(true);
      },
    },
    {
      label: 'Helpdesk Query',
      icon: Question,
      badge: String(tickets.length),
      onClick: () => openContactTicketModal({ category: 'GENERAL' }),
    },
    {
      label: 'Change Password',
      icon: Key,
      badge: null,
      onClick: () => navigate('/student/change-password'),
    },
  ];

  const visibleQuickLinks = searchQuery
    ? quickLinks.filter((q) => q.label.toLowerCase().includes(searchQuery))
    : quickLinks;

  const visibleNotifications = searchQuery
    ? notifications.filter(
        (n) =>
          (n.title || '').toLowerCase().includes(searchQuery) ||
          (n.message || '').toLowerCase().includes(searchQuery) ||
          (n.category || '').toLowerCase().includes(searchQuery) ||
          (n.targetSubject || '').toLowerCase().includes(searchQuery)
      )
    : notifications;

  const selectedModalRoute =
    (transportData.routes || []).find((r) => r.id === optInForm.routeId) ||
    (transportData.routes || [])[0];
  const selectedModalStops = selectedModalRoute?.stops || [];
  const pickedModalStop =
    selectedModalStops.find((s) => s.id === optInForm.stopId) || selectedModalStops[0];

  return (
    <div className="space-y-8 pb-24">
      {/* SECTION 1: Top Welcome, Deadline Strip & Quick Links Pill Bar */}
      <section id="sec-top" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-xl font-bold tracking-tight text-[#0A2240]">
              Welcome back, {user?.firstName || user?.name}
            </h1>
            <p className="text-xs text-[#64748B]">
              Roll #:{' '}
              <span className="font-tabular font-semibold text-[#0A2240]">{user?.rollNumber}</span>{' '}
              • Class{' '}
              <span className="font-semibold text-[#0A2240]">
                {user?.className} — Section {user?.section}
              </span>{' '}
              {user?.academicYear ? `(${user.academicYear})` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              loadAll();
              loadAttendance();
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0A2240] shadow-2xs transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
          >
            <ArrowsClockwise
              className={`h-3.5 w-3.5 text-[#8C6A22] ${loading ? 'animate-spin' : ''}`}
            />
            <span>Refresh Portal</span>
          </button>
        </div>

        {notice && (
          <div className="flex items-center justify-between rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs text-[#047857]">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              className="font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        {dashboard?.nearestFeeDueDate && Number(feesData.summary?.totalPending || 0) > 0 && (
          <button
            type="button"
            onClick={() => (firstUnpaidFee ? setPayFeeTarget(firstUnpaidFee) : scrollToBlock('sec-finance'))}
            className="flex w-full items-center justify-between rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] px-4 py-2.5 text-left text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
          >
            <span className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-[#8C6A22]" weight="duotone" />
              <span>
                Next Fee Due Date:{' '}
                <span className="font-tabular">{formatDate(dashboard.nearestFeeDueDate)}</span> •
                Pending Balance:{' '}
                <span className="font-tabular text-[#B91C1C]">
                  {formatInr(feesData.summary.totalPending)}
                </span>
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-[#8C6A22] underline">
              <span>Pay Online</span>
              <ArrowRight className="h-3.5 w-3.5" weight="bold" />
            </span>
          </button>
        )}

        {/* Quick Links Pill Bar */}
        <div className="prestige-card rounded-xl p-4">
          <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
            Quick Links
          </div>
          <div className="flex flex-wrap gap-2">
            {(visibleQuickLinks.length > 0 ? visibleQuickLinks : quickLinks).map((pill) => {
              const PillIcon = pill.icon;
              return (
                <button
                  key={pill.label}
                  type="button"
                  onClick={pill.onClick}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6ED] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#0A2240] hover:bg-[#FAF9F6]"
                >
                  {PillIcon && <PillIcon className="h-3.5 w-3.5 text-[#8C6A22]" />}
                  <span>{pill.label}</span>
                  {pill.badge !== null && pill.badge !== undefined && (
                    <span className="font-tabular rounded-md border border-[#E6D5A9] bg-[#FBF6EA] px-1.5 py-0.5 text-[10px] font-semibold text-[#8C6A22]">
                      {pill.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 2: Featured Spotlight, Happenings & Announcements */}
      <section id="sec-feed" className="scroll-mt-24 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
        {/* Col 1: Featured Campus & Achievements Spotlight */}
        <div className="flex h-[340px] flex-col overflow-hidden rounded-xl border border-[#E6E8EC] bg-[#081A33] text-white shadow-[0_1px_2px_rgba(10,34,64,0.04)] md:col-span-2 lg:col-span-5 lg:h-[380px]">
          <div className="relative flex-1 overflow-hidden">
            {activeSlide?.mediaType === 'VIDEO' && activeSlide?.mediaUrl ? (
              <video
                src={activeSlide.mediaUrl}
                controls
                className="h-full w-full bg-black object-cover"
              />
            ) : (
              <img
                src={activeSlide?.mediaUrl || '/rms-hero.jpg'}
                alt={activeSlide?.title || 'RMS World School'}
                className="h-full w-full object-cover"
              />
            )}

            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 p-4 pt-12"
              style={{
                background:
                  'linear-gradient(180deg, rgba(8,27,51,0) 0%, rgba(8,27,51,0.92) 70%)',
              }}
            >
              <span className="inline-block rounded-full bg-[#C5A059] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0B2545]">
                {activeSlide?.category || 'CAMPUS'}
              </span>
              <h3 className="mt-1.5 line-clamp-1 text-sm font-bold text-white">
                {activeSlide?.title}
              </h3>
              <p className="mt-0.5 line-clamp-2 text-xs text-slate-200">{activeSlide?.caption}</p>
            </div>

            {spotlightSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setSpotlightIndex(
                      (prev) => (prev - 1 + spotlightSlides.length) % spotlightSlides.length
                    )
                  }
                  className="absolute top-1/2 left-2.5 -translate-y-1/2 rounded-full bg-[#081A33]/75 p-1.5 text-white hover:bg-[#0A2240]"
                  aria-label="Previous Slide"
                >
                  <CaretLeft className="h-4 w-4" weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSpotlightIndex((prev) => (prev + 1) % spotlightSlides.length)
                  }
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-[#081A33]/75 p-1.5 text-white hover:bg-[#0A2240]"
                  aria-label="Next Slide"
                >
                  <CaretRight className="h-4 w-4" weight="bold" />
                </button>
              </>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 bg-[#0A2240] px-4 py-2 text-[11px] text-[#E8CA7A]">
            <span>Campus &amp; Achievements Spotlight</span>
            <span className="font-tabular">
              {spotlightIndex + 1} / {spotlightSlides.length}
            </span>
          </div>
        </div>

        {/* Col 2: Happenings Block */}
        <div className="lg:col-span-4">
          <DashboardBlock
            title="Happenings"
            icon={Newspaper}
            badge={happenings.length}
            heightClass="h-[380px]"
          >
            {happenings.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No school happenings published yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {happenings.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPreviewHappening(item)}
                    className="w-full rounded-xl border border-[#E6E8EC] border-l-4 border-l-[#C89B3C] bg-[#FAF9F6] p-3 text-left transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge label={item.category} tone="gold" />
                      <span className="font-tabular text-[10px] text-[#64748B]">
                        {formatDate(item.eventDate)}
                      </span>
                    </div>
                    <p className="font-heading mt-1.5 line-clamp-1 text-xs font-bold text-[#0A2240]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[#334155]">
                      {item.description}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>

        {/* Col 3: Announcements Block */}
        <div className="lg:col-span-3">
          <DashboardBlock
            title="Announcements"
            icon={Bell}
            badge={visibleNotifications.length}
            heightClass="h-[380px]"
          >
            {visibleNotifications.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No announcements right now.
              </p>
            ) : (
              <div className="space-y-2.5">
                {visibleNotifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-[#E6E8EC] bg-white p-3 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <StatusBadge label={n.category || 'GENERAL'} tone="info" />
                      {n.isPinned && <PushPin className="h-3.5 w-3.5 text-[#8C6A22]" weight="fill" />}
                    </div>
                    <p className="font-heading mt-1.5 text-xs font-bold text-[#0A2240]">{n.title}</p>
                    <p className="mt-1 line-clamp-3 text-[11px] text-[#334155]">{n.message}</p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-[#64748B]">
                      <span className="truncate">
                        {n.postedByName || 'Administration'}
                        {n.targetSubject ? ` (${n.targetSubject})` : ''}
                      </span>
                      <span className="font-tabular">{formatDate(n.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>
      </section>

      {/* SECTION 3: Core 4-Card Row (Marks, Fee Tile, Attendance, Exams & Results) */}
      <section id="sec-academics" className="scroll-mt-24 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
        {/* Card 1: My Subjects & Marks */}
        <div className="lg:col-span-4">
          <DashboardBlock
            title="My Subjects & Marks"
            icon={ClipboardText}
            badge={filteredMarks.length}
            heightClass="h-[360px]"
            headerRight={
              examNames.length > 0 ? (
                <select
                  value={marksExamFilter}
                  onChange={(e) => setMarksExamFilter(e.target.value)}
                  className="rounded-lg border border-[#E6E8EC] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#0A2240] focus:border-[#C89B3C] focus:outline-none"
                >
                  <option value="">All Exams</option>
                  {examNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              ) : null
            }
            footer={
              <>
                <span className="font-bold text-[#0B2545]">
                  OVERALL :{' '}
                  <span className="text-[#85662D]">
                    {Number(dashboard?.overallResultPercentage || 0).toFixed(1)}%
                  </span>
                </span>
                <span className="font-bold text-[#0B2545]">
                  ATTENDANCE :{' '}
                  <span className="text-emerald-700">
                    {Math.round(Number(dashboard?.attendancePercentage || 0))}%
                  </span>
                </span>
              </>
            }
          >
            {filteredMarks.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No subject marks evaluated yet.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredMarks.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/35 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-bold text-[#0B2545]">{m.subject}</p>
                      <p className="truncate text-[10px] text-slate-500">
                        {m.examName} • {m.enteredByName || 'Faculty'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-tabular font-semibold text-[#0A2240]">
                        {m.marksObtained}/{m.maxMarks}
                      </span>
                      <StatusBadge label={m.grade} tone="gold" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>

        {/* Card 2: Fee Summary Tile */}
        <div className="lg:col-span-2">
          <DashboardBlock
            title="Fee"
            icon={CurrencyInr}
            heightClass="h-[360px]"
            footer={
              <button
                type="button"
                onClick={() => scrollToBlock('sec-finance')}
                className="w-full rounded-lg bg-[#0A2240] py-1.5 text-center text-[11px] font-semibold text-[#E8CA7A] transition-colors hover:bg-[#13345E]"
              >
                Transactions &amp; Fees
              </button>
            }
          >
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Balance Payable
              </p>
              <p
                className={`font-tabular mt-1 text-2xl font-bold ${
                  Number(feesData.summary?.totalPending || 0) > 0
                    ? 'text-[#0A2240]'
                    : 'text-[#047857]'
                }`}
              >
                {formatInr(feesData.summary?.totalPending || 0)}
              </p>

              {Number(feesData.summary?.totalScholarshipDiscount || 0) > 0 && (
                <span className="font-tabular mt-2 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-semibold text-[#047857]">
                  -{formatInr(feesData.summary.totalScholarshipDiscount)} Scholarship
                </span>
              )}

              <button
                type="button"
                onClick={() =>
                  firstUnpaidFee ? setPayFeeTarget(firstUnpaidFee) : scrollToBlock('sec-finance')
                }
                className="mt-5 w-full rounded-lg border border-[#C89B3C] bg-[#FBF6EA] py-2 text-xs font-bold text-[#0A2240] transition-colors hover:bg-[#F3E5C2]"
              >
                Pay Online
              </button>
            </div>
          </DashboardBlock>
        </div>

        {/* Card 3: Attendance */}
        <div className="lg:col-span-3">
          <DashboardBlock
            title="Attendance"
            icon={Calendar}
            badge={`${Math.round(Number(attSummary.percentage ?? 0))}%`}
            heightClass="h-[360px]"
            headerRight={
              <select
                value={attMonth}
                onChange={(e) => setAttMonth(e.target.value)}
                className="rounded-lg border border-[#E6E8EC] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#0A2240] focus:border-[#C89B3C] focus:outline-none"
              >
                <option value="">All Months</option>
                {MONTHS.map((m, idx) => (
                  <option key={m} value={String(idx + 1)}>
                    {m}
                  </option>
                ))}
              </select>
            }
            footer={
              <>
                <span className="font-semibold text-emerald-700">
                  Present: {attSummary.present ?? 0}
                </span>
                <span className="font-semibold text-slate-600">
                  Total Days: {attSummary.totalMarked ?? 0}
                </span>
              </>
            }
          >
            {attRecords.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No attendance logs marked for this month.
              </p>
            ) : (
              <div className="space-y-1.5">
                {attRecords.map((r) => {
                  const style = attendanceRowStyle(r.status);
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-[11px] ${style.row}`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-bold">{formatDate(r.date)}</p>
                        {r.remarks && (
                          <p className="truncate text-[10px] opacity-80">{r.remarks}</p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${style.badge}`}
                      >
                        {style.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </DashboardBlock>
        </div>

        {/* Card 4: Exams & Yearly Results */}
        <div id="sec-exams" className="scroll-mt-24 lg:col-span-3">
          <DashboardBlock
            title="Exams & Results"
            icon={BookOpen}
            heightClass="h-[360px]"
            headerRight={
              <div className="flex rounded-full border border-[#C5A059] bg-white p-0.5 text-[10px] font-bold shadow-2xs">
                <button
                  type="button"
                  onClick={() => setExamsMode('datesheet')}
                  className={`rounded-full px-2 py-0.5 transition ${
                    examsMode === 'datesheet'
                      ? 'bg-[#0B2545] text-[#E3C68A]'
                      : 'text-[#0B2545]'
                  }`}
                >
                  Datesheet
                </button>
                <button
                  type="button"
                  onClick={() => setExamsMode('results')}
                  className={`rounded-full px-2 py-0.5 transition ${
                    examsMode === 'results'
                      ? 'bg-[#0B2545] text-[#E3C68A]'
                      : 'text-[#0B2545]'
                  }`}
                >
                  Yearly
                </button>
              </div>
            }
            footer={
              <>
                <span className="font-semibold text-[#0B2545]">
                  Cumulative: {Number(resultsData?.cumulativePercentage || 0).toFixed(1)}%
                </span>
                <span className="font-bold text-[#85662D]">
                  Grade: {resultsData?.cumulativeGrade || '—'}
                </span>
              </>
            }
          >
            {examsMode === 'datesheet' ? (
              upcomingSchedules.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  No upcoming exams in datesheet.
                </p>
              ) : (
                <div className="space-y-2">
                  {upcomingSchedules.map((ex) => (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/40 p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-[#0B2545]">{ex.subject}</span>
                        <span className="font-mono text-[10px] font-semibold text-[#85662D]">
                          {formatDate(ex.examDate)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{ex.examName}</p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {ex.startTime}–{ex.endTime} • Rm {ex.roomNumber || 'TBA'} • Max {ex.maxMarks}
                      </p>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-2">
                {(resultsData?.yearlyHistory || []).map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/40 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0B2545]">
                        {row.className} ({row.academicYear})
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {row.totalMarksObtained}/{row.totalMaxMarks} • {row.resultStatus}
                      </p>
                    </div>
                    <StatusBadge
                      label={`${Number(row.percentage).toFixed(1)}% (${row.grade})`}
                      tone="success"
                    />
                  </div>
                ))}

                {resultsData?.currentYearComputed && (
                  <div className="flex items-center justify-between rounded-xl border border-[#C5A059]/40 bg-white px-3 py-2 text-xs">
                    <div>
                      <p className="font-bold text-[#0B2545]">
                        {resultsData.currentYearComputed.className} (Current)
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {resultsData.currentYearComputed.assessmentsCount} assessments
                      </p>
                    </div>
                    <StatusBadge
                      label={
                        resultsData.currentYearComputed.assessmentsCount > 0
                          ? `${Number(resultsData.currentYearComputed.percentage).toFixed(1)}% (${resultsData.currentYearComputed.grade})`
                          : 'Pending'
                      }
                      tone="navy"
                    />
                  </div>
                )}
              </div>
            )}
          </DashboardBlock>
        </div>
      </section>

      {/* SECTION 4: Fee Records & Statements, Facilities & Transport, Scholarships */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Fee Records & Statements */}
        <div id="sec-finance" className="scroll-mt-24 lg:col-span-4">
          <DashboardBlock
            title="Fee Records & Statements"
            icon={FileText}
            heightClass="h-[380px]"
            headerRight={
              <div className="flex rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-0.5 text-[10px] font-semibold">
                {['records', 'payments', 'statements'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFinanceTab(t)}
                    className={`rounded-md px-2 py-0.5 capitalize transition-colors ${
                      financeTab === t ? 'bg-[#0A2240] text-[#E8CA7A]' : 'text-[#0A2240]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            }
            footer={
              <>
                <span className="font-tabular text-[11px] font-semibold text-[#047857]">
                  Paid: {formatInr(feesData.summary?.totalPaid || 0)}
                </span>
                <span className="font-tabular text-[11px] font-semibold text-[#8C6A22]">
                  Pending: {formatInr(feesData.summary?.totalPending || 0)}
                </span>
              </>
            }
          >
            {financeTab === 'records' ? (
              (feesData.records || []).length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  No fee records assigned yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {(feesData.records || []).map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[#E5E9F2] bg-white p-3 text-xs shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#0B2545]">{r.feeTitle}</p>
                          <p className="text-[10px] text-slate-500">
                            {r.feeCategory || 'TUITION'} • Due {formatDate(r.dueDate)}
                          </p>
                        </div>
                        <StatusBadge
                          label={r.status}
                          tone={
                            r.status === 'PAID'
                              ? 'success'
                              : r.status === 'UNDER_REVIEW' || r.status === 'PARTIAL'
                                ? 'warning'
                                : 'danger'
                          }
                        />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px]">
                        <div>
                          <span className="text-slate-500">Orig {formatInr(r.originalAmount)}</span>
                          {Number(r.scholarshipDiscount) > 0 && (
                            <span className="ml-1.5 font-semibold text-emerald-700">
                              (-{formatInr(r.scholarshipDiscount)})
                            </span>
                          )}
                          <span className="ml-1.5 font-bold text-[#0B2545]">
                            Net {formatInr(r.totalAmount)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {Number(r.pendingAmount) > 0 && (
                            <button
                              type="button"
                              onClick={() => setPayFeeTarget(r)}
                              className="rounded-lg bg-[#0B2545] px-2.5 py-1 text-[10px] font-bold text-[#E3C68A] hover:bg-[#123663]"
                            >
                              Pay {formatInr(r.pendingAmount)}
                            </button>
                          )}
                          {(r.status === 'PAID' ||
                            r.status === 'PARTIAL' ||
                            Number(r.paidAmount || 0) > 0) && (
                            <button
                              type="button"
                              onClick={() => handleDownloadSingleFeePdf(r)}
                              disabled={downloadingPdf === `rec-${r.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-1 text-[10px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C] disabled:opacity-50"
                            >
                              <DownloadSimple className="h-3 w-3 text-[#8C6A22]" />
                              <span>
                                {downloadingPdf === `rec-${r.id}` ? 'PDF...' : 'Fee Statement'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : financeTab === 'payments' ? (
              (feesData.payments || []).length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  No payments submitted yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {(feesData.payments || []).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/40 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-mono font-bold text-[#0B2545]">{p.receiptNumber}</p>
                        <p className="text-[10px] text-slate-500">
                          {formatInr(p.amount)} • {p.paymentMethod} • {p.status}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenReceipt(p.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#C5A059] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#0B2545]"
                      >
                        <Receipt className="h-3 w-3 text-[#8C6A22]" />
                        Receipt
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : (statementsData.statements || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                <p>No Admin-issued archived statements yet.</p>
                <p className="mt-1 text-[11px]">
                  Use Fee Statement PDF in Quick Links above for a full consolidated download.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {(statementsData.statements || []).map((stmt) => (
                  <div
                    key={stmt.id}
                    className="flex items-center justify-between rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/40 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#85662D]">{stmt.statementNumber}</p>
                      <p className="text-[10px] text-slate-500">
                        {stmt.title} • Bal {formatInr(stmt.balanceDue)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadIssuedPdf(stmt)}
                      disabled={downloadingPdf === stmt.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#C5A059] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#0B2545]"
                    >
                      <DownloadSimple className="h-3 w-3" />
                      PDF
                    </button>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>

        {/* Facilities & Transport + Scholarships */}
        <div id="sec-facilities" className="scroll-mt-24 grid grid-cols-1 gap-5 md:grid-cols-2 lg:col-span-8">
          {/* Facilities & Transport */}
          <div>
            <DashboardBlock
              title="Facilities & Transport"
              icon={Bus}
              badge={transportData.routes?.length || 0}
              heightClass="h-[380px]"
              footer={
                transportData.allocation?.status === 'ACTIVE' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setTransportModalOpen(true)}
                      className="font-bold text-[#0B2545] underline"
                    >
                      Change Stop
                    </button>
                    <button
                      type="button"
                      onClick={handleOptOutTransport}
                      className="rounded-full bg-rose-600 px-3 py-1 text-[10px] font-bold text-white"
                    >
                      Cancel Enrollment
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-[11px] text-slate-500">Not enrolled yet</span>
                    <button
                      type="button"
                      onClick={() => setTransportModalOpen(true)}
                      className="rounded-full bg-[#0B2545] px-3 py-1 text-[10px] font-bold text-[#E3C68A]"
                    >
                      Enroll
                    </button>
                  </>
                )
              }
            >
              {transportData.allocation?.status === 'ACTIVE' && (
                <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-900">
                      Enrolled: {transportData.allocation.route?.routeCode}
                    </span>
                    <StatusBadge
                      label={transportData.allocation.billingCycle}
                      tone="success"
                    />
                  </div>
                  <p className="mt-1 font-medium text-emerald-800">
                    {transportData.allocation.stop?.stopName} •{' '}
                    {formatInr(transportData.allocation.optedFeeAmount)}
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Pickup {transportData.allocation.stop?.pickupTime} / Drop{' '}
                    {transportData.allocation.stop?.dropTime}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                {(transportData.routes || []).map((route) => (
                  <div
                    key={route.id}
                    className="rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/40 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0B2545]">
                        {route.routeCode} — {route.routeName}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      {route.campusName} • Bus {route.vehicleNumber || '-'} • Driver{' '}
                      {route.driverName || '-'}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {(route.stops || []).map((st) => (
                        <span
                          key={st.id}
                          className="rounded-md border border-[#E5E9F2] bg-white px-1.5 py-0.5 text-[10px] text-[#0B2545]"
                        >
                          {st.stopName} ({formatInr(st.monthlyFee)})
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </DashboardBlock>
          </div>

          {/* Scholarships */}
          <div>
            <DashboardBlock
              title="Scholarships"
              icon={Trophy}
              badge={(scholarshipData.myScholarships || []).length}
              heightClass="h-[380px]"
              footer={
                <>
                  <span className="font-semibold text-emerald-700">
                    Total Saved: {formatInr(scholarshipData.totalScholarshipSaved || 0)}
                  </span>
                  <span className="text-[11px] text-slate-500">Auto-deducted from fees</span>
                </>
              }
            >
              {(scholarshipData.myScholarships || []).length > 0 && (
                <div className="mb-3 space-y-1.5">
                  {(scholarshipData.myScholarships || []).map((ms) => (
                    <div
                      key={ms.id}
                      className="rounded-xl border border-[#C5A059]/40 bg-[#FAF6EC] px-3 py-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#0B2545]">{ms.scheme?.title}</p>
                          <p className="text-[10px] text-slate-600">
                            {ms.discountValue > 0
                              ? ms.discountType === 'PERCENTAGE'
                                ? `${ms.discountValue}% Concession`
                                : `${formatInr(ms.discountValue)} Concession`
                              : ms.feePaymentStatus === 'PENDING_ONLINE'
                                ? 'Online Fee Verifying'
                                : ms.feePaymentStatus === 'PENDING_OFFLINE'
                                  ? 'Counter Fee Due'
                                  : ms.feePaymentStatus === 'PAID'
                                    ? 'Application Fee Paid'
                                    : 'Pending Review'}
                          </p>
                        </div>
                        <StatusBadge
                          label={ms.applicationStatus}
                          tone={
                            ms.applicationStatus === 'AWARDED'
                              ? 'success'
                              : ms.applicationStatus === 'CANCELLED' ||
                                  ms.applicationStatus === 'REJECTED'
                                ? 'danger'
                                : 'gold'
                          }
                        />
                      </div>

                      {ms.applicationStatus === 'APPLIED' && !ms.cancellationRequested && (
                        <div className="mt-2 flex justify-end border-t border-[#E6D5A9]/60 pt-1.5">
                          <button
                            type="button"
                            onClick={() => setCancelScholarshipTarget(ms)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                          >
                            <Prohibit className="h-3 w-3" />
                            <span>Request Cancellation</span>
                          </button>
                        </div>
                      )}
                      {ms.cancellationRequested && (
                        <p className="mt-1.5 text-[10px] font-semibold text-[#B45309]">
                          Cancellation Requested — Pending Admin Review
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                {(scholarshipData.schemes || []).map((scheme) => {
                  const existing = appliedScholarshipMap.get(scheme.id);
                  const isBlocked = existing && existing.applicationStatus !== 'CANCELLED';
                  const appFee = Number(scheme.applicationFee || 0);
                  return (
                    <div
                      key={scheme.id}
                      className="rounded-xl border border-[#E5E9F2] bg-white p-3 text-xs shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#0B2545]">{scheme.title}</p>
                          <p className="text-[10px] text-slate-500">
                            Up to{' '}
                            {scheme.discountType === 'PERCENTAGE'
                              ? `${scheme.maxDiscountValue}%`
                              : formatInr(scheme.maxDiscountValue)}{' '}
                            • {scheme.applicableFeeCategory} •{' '}
                            <span className="font-tabular font-semibold text-[#8C6A22]">
                              {appFee > 0 ? `Fee ${formatInr(appFee)}` : 'Free'}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isBlocked}
                          onClick={() => setApplyScholarshipTarget(scheme)}
                          className="shrink-0 rounded-lg bg-[#0B2545] px-2.5 py-1 text-[10px] font-bold text-[#E3C68A] hover:bg-[#123663] disabled:opacity-50"
                        >
                          {isBlocked
                            ? existing.applicationStatus
                            : existing?.applicationStatus === 'CANCELLED'
                              ? 'Re-Apply'
                              : 'Apply'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </DashboardBlock>
          </div>
        </div>
      </section>

      {/* SECTION 5: Timetable, Leaves & Helpdesk Row */}
      <section id="sec-services" className="scroll-mt-24 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
        {/* Class Time Table */}
        <div className="lg:col-span-4">
          <DashboardBlock
            title="Class Time Table"
            icon={Clock}
            heightClass="h-[360px]"
            footer={
              <span className="text-[11px] text-slate-500">
                Class {user?.className} — Section {user?.section}
              </span>
            }
          >
            <div className="mb-3 flex flex-wrap gap-1">
              {DAYS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setTimetableDay(d.key)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                    timetableDay === d.key
                      ? 'bg-[#0B2545] text-[#E3C68A]'
                      : 'bg-[#FAF6EC] text-[#0B2545] hover:bg-[#F2E6CA]'
                  }`}
                >
                  {d.short}
                </button>
              ))}
            </div>

            {daySlots.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No Timetable Available for {timetableDay}.
              </p>
            ) : (
              <div className="space-y-2">
                {daySlots.map((slot) => (
                  <div
                    key={slot.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      slot.isTeacherAbsent
                        ? 'border-[#FECACA] bg-[#FEF2F2]/80'
                        : 'border-[#E5E9F2] bg-[#FAF6EC]/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold text-[#0B2545]">
                          P{slot.periodNumber}: {slot.subject}
                        </p>
                        {slot.isTeacherAbsent && (
                          <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                            Teacher Absent
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500">
                        {slot.teacherName || 'TBA'} {slot.roomNumber ? `• Rm ${slot.roomNumber}` : ''}
                      </p>
                      {slot.isTeacherAbsent && slot.overrideNote && (
                        <p className="mt-0.5 text-[10px] font-medium text-[#B91C1C]">
                          {slot.overrideNote}
                        </p>
                      )}
                    </div>
                    <span className="font-mono shrink-0 text-[10px] font-semibold text-[#85662D]">
                      {slot.startTime}–{slot.endTime}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>

        {/* Leave Applications */}
        <div className="lg:col-span-4">
          <DashboardBlock
            title="Leave Applications"
            icon={FileText}
            badge={leaves.length}
            heightClass="h-[360px]"
            footer={
              <>
                <span className="text-[11px] text-slate-500">
                  Pending: {leaves.filter((l) => l.status === 'PENDING').length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLeaveError('');
                    setLeaveModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#0B2545] px-3 py-1 text-[10px] font-bold text-[#E3C68A] hover:bg-[#123663]"
                >
                  <Plus className="h-3 w-3" />
                  Apply Leave
                </button>
              </>
            }
          >
            {leaves.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No leave applications submitted yet.
              </p>
            ) : (
              <div className="space-y-2">
                {leaves.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-xl border border-[#E5E9F2] bg-white p-2.5 text-xs shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0B2545]">
                        {formatDate(l.fromDate)} – {formatDate(l.toDate)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge
                          label={l.status}
                          tone={
                            l.status === 'APPROVED'
                              ? 'success'
                              : l.status === 'REJECTED'
                                ? 'danger'
                                : 'warning'
                          }
                        />
                        {l.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleCancelLeave(l.id)}
                            className="text-rose-600 hover:text-rose-800"
                            title="Cancel Pending Leave"
                          >
                            <Trash className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">{l.reason}</p>
                    {l.adminRemarks && (
                      <p className="mt-1 text-[10px] italic text-slate-500">
                        Admin: {l.adminRemarks}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>

        {/* Help & Support */}
        <div className="md:col-span-2 lg:col-span-4">
          <DashboardBlock
            title="Help & Support"
            icon={Question}
            badge={tickets.length}
            heightClass="h-[360px]"
            footer={
              <>
                <span className="text-[11px] text-slate-500">
                  Open: {tickets.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length}
                </span>
                <button
                  type="button"
                  onClick={() => openContactTicketModal({ category: 'GENERAL' })}
                  className="inline-flex items-center gap-1 rounded-full bg-[#0B2545] px-3 py-1 text-[10px] font-bold text-[#E3C68A] hover:bg-[#123663]"
                >
                  <Plus className="h-3 w-3" />
                  Raise Ticket
                </button>
              </>
            }
          >
            {tickets.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No support tickets raised yet.
              </p>
            ) : (
              <div className="space-y-2">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-[#E5E9F2] bg-white p-2.5 text-xs shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-tabular text-[10px] font-bold text-[#85662D]">
                        {t.ticketNumber}
                      </span>
                      <StatusBadge
                        label={t.status}
                        tone={
                          t.status === 'CLOSED'
                            ? 'danger'
                            : t.status === 'RESOLVED'
                              ? 'success'
                              : 'warning'
                        }
                      />
                    </div>
                    <p className="mt-1 font-bold text-[#0B2545]">{t.subject}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">{t.message}</p>
                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-1.5">
                      <span className="truncate text-[10px] text-slate-500">
                        {t.adminReply ? `Latest: ${t.adminReply}` : t.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => setChatTicketTarget(t)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-0.5 text-[10px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
                      >
                        {t.status === 'CLOSED' ? (
                          <LockKey className="h-3 w-3 text-[#B91C1C]" />
                        ) : (
                          <ChatCircleText className="h-3 w-3 text-[#8C6A22]" weight="duotone" />
                        )}
                        <span>{t.status === 'CLOSED' ? 'View Thread' : 'Open Chat'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>
      </section>

      {/* SECTION 6: Know Your Authorities & My Subject Teachers (Horizontal Card Carousel) */}
      <section id="sec-directory" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A2240] text-[#E8CA7A]">
              <UserCheck className="h-4 w-4" weight="duotone" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-[#0A2240]">
                Know Your Authorities &amp; My Teachers
              </h2>
              <p className="text-xs text-[#64748B]">
                School heads and faculty currently assigned to Class {user?.className} — Section{' '}
                {user?.section}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap rounded-xl border border-[#E6E8EC] bg-white p-1 text-xs font-semibold shadow-2xs">
              {[
                { key: 'ALL', label: 'All' },
                {
                  key: 'AUTHORITIES',
                  label: `School Authorities (${(directoryData.authorities || []).length})`,
                },
                {
                  key: 'TEACHERS',
                  label: `My Class Teachers (${(directoryData.myTeachers || []).length})`,
                },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setDirectoryFilter(tab.key)}
                  className={`rounded-lg px-3 py-1 transition-colors ${
                    directoryFilter === tab.key
                      ? 'bg-[#0A2240] text-[#E8CA7A]'
                      : 'text-[#0A2240] hover:bg-[#FBF6EA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                directoryScrollRef.current?.scrollBy({ left: -300, behavior: 'smooth' })
              }
              className="rounded-lg border border-[#E6E8EC] bg-white p-2 text-[#0A2240] shadow-2xs transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
              aria-label="Scroll Left"
            >
              <CaretLeft className="h-4 w-4" weight="bold" />
            </button>
            <button
              type="button"
              onClick={() =>
                directoryScrollRef.current?.scrollBy({ left: 300, behavior: 'smooth' })
              }
              className="rounded-lg border border-[#E6E8EC] bg-white p-2 text-[#0A2240] shadow-2xs transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
              aria-label="Scroll Right"
            >
              <CaretRight className="h-4 w-4" weight="bold" />
            </button>
          </div>
        </div>

        {directoryCards.length === 0 ? (
          <div className="prestige-card rounded-xl p-8 text-center text-xs text-[#64748B]">
            No contacts found for this view yet. Once Administration adds School Authorities or
            assigns teachers to Class {user?.className}-{user?.section}, they will appear here.
          </div>
        ) : (
          <div
            ref={directoryScrollRef}
            className="custom-scrollbar flex gap-5 overflow-x-auto overflow-y-hidden touch-pan-x pb-3 scroll-smooth"
          >
            {directoryCards.map((card) => (
              <div
                key={card.key}
                className="prestige-card flex w-[270px] shrink-0 flex-col overflow-hidden rounded-xl transition-shadow hover:shadow-md"
              >
                {/* Circular Photo */}
                {card.photoUrl ? (
                  <img
                    src={card.photoUrl}
                    alt={card.name}
                    className="mx-auto mt-5 mb-4 h-24 w-24 rounded-full border-2 border-[#C89B3C] object-cover shadow-sm"
                  />
                ) : (
                  <div className="mx-auto mt-5 mb-4 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#C89B3C] bg-[#0A2240] text-xl font-bold text-[#E8CA7A] shadow-sm">
                    {initialsOf(card.name)}
                  </div>
                )}

                {/* Role Banner Strip */}
                <div className="border-y border-[#E6D5A9] bg-[#FBF6EA] px-3 py-2 text-center text-xs font-bold uppercase tracking-wider text-[#0A2240]">
                  {card.roleBanner}
                </div>

                {/* Details */}
                <div className="flex-1 space-y-1.5 p-4 text-xs">
                  <p className="font-heading text-sm font-bold text-[#0A2240]">{card.name}</p>
                  <p className="font-medium text-[#334155]">{card.designation}</p>
                  {card.detailLine && (
                    <p className="text-[11px] text-[#64748B]">{card.detailLine}</p>
                  )}

                  {card.email && (
                    <p className="flex items-center gap-1.5 pt-1 text-[11px] text-[#334155]">
                      <Envelope className="h-3.5 w-3.5 shrink-0 text-[#C89B3C]" weight="duotone" />
                      <span className="truncate">{card.email}</span>
                    </p>
                  )}
                  {card.phone && (
                    <p className="flex items-center gap-1.5 text-[11px] text-[#334155]">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#C89B3C]" weight="duotone" />
                      <span className="font-tabular">{card.phone}</span>
                    </p>
                  )}
                  {card.officeHours && (
                    <p className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                      <Buildings className="h-3.5 w-3.5 shrink-0 text-[#C89B3C]" weight="duotone" />
                      <span className="truncate">{card.officeHours}</span>
                    </p>
                  )}
                </div>

                {/* Contact Action Pill */}
                <div className="px-4 pt-1 pb-4 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      openContactTicketModal({
                        subject: `Query for ${card.name} (${card.roleBanner})`,
                        category: card.group === 'TEACHERS' ? 'ACADEMIC' : 'ADMINISTRATION',
                      })
                    }
                    className="w-full rounded-lg bg-[#0A2240] py-2 text-xs font-semibold text-[#E8CA7A] transition-colors hover:bg-[#13345E]"
                  >
                    Contact / Raise Query
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MODALS */}
      {/* 1. Happening Preview Modal */}
      <ModalShell
        isOpen={Boolean(previewHappening)}
        onClose={() => setPreviewHappening(null)}
        title={previewHappening?.title || 'Happening Details'}
        subtitle={
          previewHappening
            ? `${previewHappening.category} • ${formatDate(previewHappening.eventDate)}`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {previewHappening && (
          <div className="space-y-4">
            {previewHappening.mediaType === 'IMAGE' && previewHappening.mediaUrl && (
              <img
                src={previewHappening.mediaUrl}
                alt={previewHappening.title}
                className="max-h-72 w-full rounded-xl object-cover"
              />
            )}
            {previewHappening.mediaType === 'VIDEO' && previewHappening.mediaUrl && (
              <video
                src={previewHappening.mediaUrl}
                controls
                className="max-h-72 w-full rounded-xl bg-black"
              />
            )}
            {!previewHappening.mediaUrl &&
              getYoutubeEmbedUrl(previewHappening.externalMediaUrl) && (
                <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                  <iframe
                    src={getYoutubeEmbedUrl(previewHappening.externalMediaUrl)}
                    title={previewHappening.title}
                    className="h-full w-full"
                    allowFullScreen
                  />
                </div>
              )}

            <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">
              {previewHappening.description}
            </p>

            {previewHappening.externalMediaUrl && (
              <a
                href={previewHappening.externalMediaUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#FAF6EC] px-3 py-1.5 text-xs font-semibold text-[#0B2545]"
              >
                <PlayCircle className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
                Open External Media
                <ArrowSquareOut className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}
      </ModalShell>

      {/* 2. Pay Fee Modal */}
      <StudentPayFeeModal
        isOpen={Boolean(payFeeTarget)}
        onClose={() => setPayFeeTarget(null)}
        feeRecord={payFeeTarget}
        onSuccess={async () => {
          setPayFeeTarget(null);
          setNotice('Fee payment submitted for admin verification.');
          await loadAll();
        }}
      />

      {/* 3. Fee Receipt Modal */}
      <StudentFeeReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={receiptData}
        loading={receiptLoading}
        error={receiptError}
      />

      {/* 4. Transport Opt-In Modal */}
      <ModalShell
        isOpen={transportModalOpen}
        onClose={() => setTransportModalOpen(false)}
        title="Enroll / Change School Transport"
        subtitle="Automatically creates or updates your Transport Fee Record"
      >
        <form onSubmit={handleOptInTransport} className="space-y-4">
          {transportError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {transportError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
              Select Bus Route *
            </label>
            <select
              required
              value={optInForm.routeId}
              onChange={(e) => {
                const nextRoute = (transportData.routes || []).find(
                  (r) => r.id === e.target.value
                );
                setOptInForm((p) => ({
                  ...p,
                  routeId: e.target.value,
                  stopId: nextRoute?.stops?.[0]?.id || '',
                }));
              }}
              className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm"
            >
              {(transportData.routes || []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.routeCode} — {r.routeName} ({r.campusName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
              Select Pickup / Drop Stop *
            </label>
            <select
              required
              value={optInForm.stopId}
              onChange={(e) => setOptInForm((p) => ({ ...p, stopId: e.target.value }))}
              className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm"
            >
              {selectedModalStops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.stopName} ({s.pickupTime} / {s.dropTime}) — {formatInr(s.monthlyFee)}/mo
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
              Billing Cycle *
            </label>
            <select
              value={optInForm.billingCycle}
              onChange={(e) => setOptInForm((p) => ({ ...p, billingCycle: e.target.value }))}
              className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm"
            >
              <option value="MONTHLY">MONTHLY (1x Monthly Fee)</option>
              <option value="QUARTERLY">QUARTERLY (3x Monthly Fee)</option>
            </select>
          </div>

          {pickedModalStop && (
            <div className="flex items-center justify-between rounded-xl border border-[#C5A059]/40 bg-[#FAF6EC] px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0B2545]">
                <MapPin className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
                {pickedModalStop.stopName}
              </span>
              <span className="font-bold text-[#0B2545]">
                {formatInr(
                  pickedModalStop.monthlyFee * (optInForm.billingCycle === 'QUARTERLY' ? 3 : 1)
                )}
              </span>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setTransportModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingTransport || !optInForm.stopId}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {savingTransport ? 'Confirming...' : 'Confirm & Enroll'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* 5. Apply Leave Modal */}
      <ModalShell
        isOpen={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        title="Apply for Student Leave"
      >
        <form onSubmit={handleApplyLeave} className="space-y-4">
          {leaveError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {leaveError}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">From Date *</label>
              <input
                type="date"
                required
                value={leaveForm.fromDate}
                onChange={(e) => setLeaveForm((p) => ({ ...p, fromDate: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">To Date *</label>
              <input
                type="date"
                required
                value={leaveForm.toDate}
                onChange={(e) => setLeaveForm((p) => ({ ...p, toDate: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Reason *</label>
            <textarea
              rows={3}
              required
              value={leaveForm.reason}
              onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))}
              className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setLeaveModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingLeave}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {savingLeave ? 'Submitting...' : 'Submit Leave'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* 6. Contact / Raise Support Ticket Modal */}
      <ModalShell
        isOpen={ticketModalOpen}
        onClose={() => setTicketModalOpen(false)}
        title="Raise Query / Help & Support Ticket"
      >
        <form onSubmit={handleCreateTicket} className="space-y-4">
          {ticketError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {ticketError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Subject *</label>
            <input
              type="text"
              required
              value={ticketForm.subject}
              onChange={(e) => setTicketForm((p) => ({ ...p, subject: e.target.value }))}
              className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Category *</label>
            <select
              value={ticketForm.category}
              onChange={(e) => setTicketForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm"
            >
              <option value="ACADEMIC">ACADEMIC</option>
              <option value="ADMINISTRATION">ADMINISTRATION</option>
              <option value="FEES">FEES</option>
              <option value="TRANSPORT">TRANSPORT</option>
              <option value="TECHNICAL">TECHNICAL</option>
              <option value="GENERAL">GENERAL</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Message *</label>
            <textarea
              rows={4}
              required
              value={ticketForm.message}
              onChange={(e) => setTicketForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Write your query clearly..."
              className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setTicketModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingTicket}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {savingTicket ? 'Submitting...' : 'Submit Ticket'}
            </button>
            </div>
          </form>
      </ModalShell>

      {/* 7. Scholarship Confirm & Fee Modal */}
      <ScholarshipApplyModal
        isOpen={Boolean(applyScholarshipTarget)}
        onClose={() => setApplyScholarshipTarget(null)}
        scheme={applyScholarshipTarget}
        paymentConfig={scholarshipData.paymentConfig || null}
        onSuccess={(res) => {
          setNotice(res.message || 'Scholarship application submitted.');
          loadAll();
        }}
      />

      {/* 8. Scholarship Cancellation Request Modal */}
      <ScholarshipCancelModal
        isOpen={Boolean(cancelScholarshipTarget)}
        onClose={() => setCancelScholarshipTarget(null)}
        application={cancelScholarshipTarget}
        onSuccess={(res) => {
          setNotice(res.message || 'Cancellation request sent to School Administration.');
          loadAll();
        }}
      />

      {/* 9. Threaded Support Ticket Chat Modal */}
      <TicketChatModal
        isOpen={Boolean(chatTicketTarget)}
        onClose={() => setChatTicketTarget(null)}
        ticket={chatTicketTarget}
        currentUserRole="STUDENT"
        fetchMessages={studentApi.listSupportTicketMessages}
        postMessage={studentApi.postSupportTicketMessage}
        onTicketUpdated={() => loadAll()}
      />
    </div>
  );
}
