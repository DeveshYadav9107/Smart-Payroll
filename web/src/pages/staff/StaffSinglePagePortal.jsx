import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowSquareOut,
  ArrowsClockwise,
  Calendar,
  CalendarCheck,
  CalendarX,
  CaretLeft,
  CaretRight,
  ChalkboardTeacher,
  ChatCircleText,
  CheckCircle,
  CheckSquare,
  ClipboardText,
  Clock,
  DownloadSimple,
  EnvelopeSimple,
  FileText,
  FloppyDisk,
  LockKey,
  Megaphone,
  Newspaper,
  PencilSimple,
  Phone,
  Plus,
  Question,
  Trash,
  UploadSimple,
  User,
  UsersThree,
  Wallet,
  WarningCircle,
} from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { holidayApi } from '../../api/holidayApi.js';
import { extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSmoothScroll } from '../../context/SmoothScrollContext.jsx';
import { DashboardBlock } from '../../components/DashboardBlock.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { PayslipModal } from '../../components/PayslipModal.jsx';
import { TicketChatModal } from '../../components/TicketChatModal.jsx';

const SCHOOL_DAYS = [
  { key: 'MONDAY', short: 'Mon' },
  { key: 'TUESDAY', short: 'Tue' },
  { key: 'WEDNESDAY', short: 'Wed' },
  { key: 'THURSDAY', short: 'Thu' },
  { key: 'FRIDAY', short: 'Fri' },
  { key: 'SATURDAY', short: 'Sat' },
];

const HAPPENING_CATEGORIES = ['ALL', 'ACHIEVEMENT', 'EVENT', 'NEWS', 'SPORTS', 'ACADEMIC'];
const HAPPENING_FORM_CATEGORIES = ['ACHIEVEMENT', 'EVENT', 'NEWS', 'SPORTS', 'ACADEMIC'];
const ANNOUNCEMENT_CATEGORIES = ['GENERAL', 'EXAM', 'MARKS', 'SCHOLARSHIP', 'FEE', 'EVENT'];
const LEAVE_TYPES = ['CASUAL', 'SICK', 'EARNED', 'MATERNITY', 'UNPAID'];
const DOC_TYPES = ['RESUME', 'CERTIFICATE', 'ID_PROOF', 'APPOINTMENT_LETTER', 'OTHER'];
const TICKET_CATEGORIES = ['PAYROLL', 'ATTENDANCE', 'HR', 'IT_SUPPORT', 'OTHER'];

const ATTENDANCE_OPTIONS = [
  { key: 'PRESENT', short: 'P', activeClass: 'bg-[#047857] text-white border-[#047857]' },
  { key: 'ABSENT', short: 'A', activeClass: 'bg-[#B91C1C] text-white border-[#B91C1C]' },
  { key: 'HALF_DAY', short: 'HD', activeClass: 'bg-[#B45309] text-white border-[#B45309]' },
  { key: 'ON_LEAVE', short: 'L', activeClass: 'bg-[#1D4ED8] text-white border-[#1D4ED8]' },
];

const MONTH_NAMES = [
  '',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function computePreviewGrade(marksObtained, maxMarks) {
  const num = Number(marksObtained);
  const max = Number(maxMarks);
  if (!Number.isFinite(num) || !Number.isFinite(max) || max <= 0) return '—';
  const pct = (num / max) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 35) return 'D';
  return 'F';
}

function getYoutubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

function statusTone(status) {
  if (status === 'APPROVED' || status === 'PAID' || status === 'RESOLVED' || status === 'CLOSED') {
    return 'success';
  }
  if (status === 'REJECTED') return 'danger';
  if (status === 'PENDING' || status === 'IN_PROGRESS') return 'warning';
  return 'neutral';
}

export function StaffSinglePagePortal() {
  const { user } = useAuth();
  const { searchQuery = '', scrollToSection: trackedScrollTo } = useOutletContext() || {};
  const { scrollToSection: rawScrollTo, resizeScroll } = useSmoothScroll();
  const scrollToSection = trackedScrollTo || rawScrollTo;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [toast, setToast] = useState('');

  // Core Datasets
  const [dashboard, setDashboard] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [happenings, setHappenings] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [payslips, setPayslips] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [holidayYear, setHolidayYear] = useState(new Date().getFullYear());
  const [authorities, setAuthorities] = useState([]);

  // Section 2: Happenings & Announcements UI State
  const [happeningCategory, setHappeningCategory] = useState('ALL');
  const [happeningModalOpen, setHappeningModalOpen] = useState(false);
  const [editingHappening, setEditingHappening] = useState(null);
  const [happeningForm, setHappeningForm] = useState({
    title: '',
    description: '',
    category: 'EVENT',
    eventDate: todayYmd(),
    externalMediaUrl: '',
    isPublished: true,
  });
  const [happeningFile, setHappeningFile] = useState(null);
  const [savingHappening, setSavingHappening] = useState(false);
  const [happeningFormError, setHappeningFormError] = useState('');
  const [deleteHappeningTarget, setDeleteHappeningTarget] = useState(null);

  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({
    assignmentKey: '',
    title: '',
    message: '',
    category: 'GENERAL',
    isPinned: false,
  });
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);
  const [announcementFormError, setAnnouncementFormError] = useState('');
  const [deleteAnnouncementTarget, setDeleteAnnouncementTarget] = useState(null);

  // Section 3A: My Timetable & Availability
  const [ttDate, setTtDate] = useState(todayYmd);
  const [ttMode, setTtMode] = useState('day');
  const [ttWeekDay, setTtWeekDay] = useState('MONDAY');
  const [ttAbsentNote, setTtAbsentNote] = useState('Teacher Absent');
  const [timetableData, setTimetableData] = useState(null);
  const [ttLoading, setTtLoading] = useState(false);
  const [ttBusyKey, setTtBusyKey] = useState('');

  // Section 3B: Period-1 Student Attendance
  const [attDate, setAttDate] = useState(todayYmd);
  const [eligibleInfo, setEligibleInfo] = useState(null);
  const [selectedAttClassKey, setSelectedAttClassKey] = useState('');
  const [attStudents, setAttStudents] = useState([]);
  const [attDrafts, setAttDrafts] = useState({});
  const [attLoading, setAttLoading] = useState(false);
  const [attSaving, setAttSaving] = useState(false);
  const [attError, setAttError] = useState('');

  // Section 4: Subject Marks Management
  const [subjects, setSubjects] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [examScheduleInfo, setExamScheduleInfo] = useState(null);
  const [markStudents, setMarkStudents] = useState([]);
  const [marksDraft, setMarksDraft] = useState({});
  const [marksLoading, setMarksLoading] = useState(false);
  const [savingMarks, setSavingMarks] = useState(false);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [examForm, setExamForm] = useState({
    assignmentKey: '',
    examName: '',
    examDate: todayYmd(),
    maxMarks: '100',
    startTime: '',
    endTime: '',
    roomNumber: '',
  });
  const [savingExam, setSavingExam] = useState(false);
  const [examFormError, setExamFormError] = useState('');

  // Section 5: Payslips, Leaves, Documents
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: 'CASUAL',
    fromDate: todayYmd(),
    toDate: todayYmd(),
    reason: '',
  });
  const [savingLeave, setSavingLeave] = useState(false);
  const [leaveFormError, setLeaveFormError] = useState('');

  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({ title: '', documentType: 'CERTIFICATE' });
  const [docFile, setDocFile] = useState(null);
  const [savingDoc, setSavingDoc] = useState(false);
  const [docFormError, setDocFormError] = useState('');

  // Section 6: Support Tickets & Holidays
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: 'HR',
    message: '',
  });
  const [savingTicket, setSavingTicket] = useState(false);
  const [ticketFormError, setTicketFormError] = useState('');
  const [chatTicket, setChatTicket] = useState(null);

  // Section 7: Authorities Carousel
  const authoritiesRailRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const loadAllPortalData = useCallback(async () => {
    setGlobalError('');
    try {
      const results = await Promise.allSettled([
        staffApi.getDashboard(),
        staffApi.listMyMarkAssignments(),
        staffApi.listHappenings(),
        staffApi.listAnnouncements(),
        staffApi.listMarkSubjects(),
        staffApi.listPayslips(),
        staffApi.listLeaves(),
        staffApi.listDocuments(),
        staffApi.listSupportTickets(),
        holidayApi.listHolidays({ year: holidayYear }),
        staffApi.listAuthorities(),
      ]);

      if (results[0].status === 'fulfilled') setDashboard(results[0].value?.data || null);
      if (results[1].status === 'fulfilled') {
        const list = results[1].value?.data?.assignments || [];
        setAssignments(list);
        if (list.length > 0) {
          const defaultKey = `${list[0].className}::${list[0].section}::${list[0].subject}`;
          setAnnouncementForm((p) => (p.assignmentKey ? p : { ...p, assignmentKey: defaultKey }));
          setExamForm((p) => (p.assignmentKey ? p : { ...p, assignmentKey: defaultKey }));
        }
      }
      if (results[2].status === 'fulfilled') setHappenings(results[2].value?.data?.happenings || []);
      if (results[3].status === 'fulfilled') {
        setAnnouncements(results[3].value?.data?.announcements || []);
      }
      if (results[4].status === 'fulfilled') {
        const list = results[4].value?.data?.subjects || [];
        setSubjects(list);
        setSelectedExamId((prev) => prev || list[0]?.id || '');
      }
      if (results[5].status === 'fulfilled') setPayslips(results[5].value?.data?.payslips || []);
      if (results[6].status === 'fulfilled') setLeaves(results[6].value?.data?.leaves || []);
      if (results[7].status === 'fulfilled') setDocuments(results[7].value?.data?.documents || []);
      if (results[8].status === 'fulfilled') setTickets(results[8].value?.data?.tickets || []);
      if (results[9].status === 'fulfilled') setHolidays(results[9].value?.data?.holidays || []);
      if (results[10].status === 'fulfilled') {
        setAuthorities(results[10].value?.data?.authorities || []);
      }
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to load faculty portal data.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
      resizeScroll();
    }
  }, [holidayYear, resizeScroll]);

  useEffect(() => {
    loadAllPortalData();
  }, [loadAllPortalData]);

  // Load Teacher Timetable whenever date changes
  const loadTimetable = useCallback(async () => {
    setTtLoading(true);
    try {
      const res = await staffApi.getTimetable({ date: ttDate });
      const payload = res.data || null;
      setTimetableData(payload);
      if (payload?.dayOfWeek && SCHOOL_DAYS.some((d) => d.key === payload.dayOfWeek)) {
        setTtWeekDay(payload.dayOfWeek);
      }
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to load timetable.'));
    } finally {
      setTtLoading(false);
      resizeScroll();
    }
  }, [ttDate, resizeScroll]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  // Load Period-1 Eligible Classes whenever attendance date changes
  const loadEligibleAttendance = useCallback(async () => {
    setAttLoading(true);
    setAttError('');
    try {
      const res = await staffApi.getStudentAttendanceEligible({ date: attDate });
      const info = res.data || { eligibleClasses: [], weeklyFirstPeriods: [] };
      setEligibleInfo(info);
      const first = info.eligibleClasses?.[0];
      if (first) {
        setSelectedAttClassKey(`${first.className}::${first.section}`);
      } else {
        setSelectedAttClassKey('');
        setAttStudents([]);
        setAttDrafts({});
      }
    } catch (err) {
      setAttError(extractApiError(err, 'Failed to check Period 1 eligibility.'));
    } finally {
      setAttLoading(false);
    }
  }, [attDate]);

  useEffect(() => {
    loadEligibleAttendance();
  }, [loadEligibleAttendance]);

  // Load Class Roster for Period-1 Attendance
  const loadAttRoster = useCallback(async () => {
    if (!selectedAttClassKey) return;
    const [className, section] = selectedAttClassKey.split('::');
    if (!className || !section) return;
    setAttLoading(true);
    setAttError('');
    try {
      const res = await staffApi.getStudentAttendance({ className, section, date: attDate });
      const roster = res.data?.students || [];
      setAttStudents(roster);
      const draft = {};
      roster.forEach((stu) => {
        draft[stu.id] = { status: stu.status || 'PRESENT', remarks: stu.remarks || '' };
      });
      setAttDrafts(draft);
    } catch (err) {
      setAttError(extractApiError(err, 'Failed to fetch student roster.'));
    } finally {
      setAttLoading(false);
      resizeScroll();
    }
  }, [selectedAttClassKey, attDate, resizeScroll]);

  useEffect(() => {
    loadAttRoster();
  }, [loadAttRoster]);

  // Load Selected Subject Exam Marks Entries
  const loadMarksEntries = useCallback(async () => {
    if (!selectedExamId) {
      setExamScheduleInfo(null);
      setMarkStudents([]);
      setMarksDraft({});
      return;
    }
    setMarksLoading(true);
    try {
      const res = await staffApi.getMarkEntries(selectedExamId);
      setExamScheduleInfo(res.data?.schedule || null);
      const list = res.data?.students || [];
      setMarkStudents(list);
      const draft = {};
      list.forEach((stu) => {
        draft[stu.id] = {
          marksObtained:
            stu.marksObtained !== null && stu.marksObtained !== undefined
              ? String(stu.marksObtained)
              : '',
          remarks: stu.remarks || '',
        };
      });
      setMarksDraft(draft);
    } catch (err) {
      setGlobalError(extractApiError(err, 'Failed to fetch student mark sheet.'));
    } finally {
      setMarksLoading(false);
      resizeScroll();
    }
  }, [selectedExamId, resizeScroll]);

  useEffect(() => {
    loadMarksEntries();
  }, [loadMarksEntries]);

  // Load Holidays separately when year changes
  useEffect(() => {
    holidayApi
      .listHolidays({ year: holidayYear })
      .then((res) => setHolidays(res.data?.holidays || []))
      .catch(() => {});
  }, [holidayYear]);

  // Filtered Views by Top Header Search
  const q = searchQuery.trim().toLowerCase();

  const filteredHappenings = useMemo(
    () =>
      happenings.filter((item) => {
        const matchesCat =
          happeningCategory === 'ALL' || item.category === happeningCategory;
        const matchesSearch =
          !q ||
          `${item.title} ${item.description} ${item.category} ${item.postedByName || ''}`
            .toLowerCase()
            .includes(q);
        return matchesCat && matchesSearch;
      }),
    [happenings, happeningCategory, q]
  );

  const filteredAnnouncements = useMemo(
    () =>
      announcements.filter(
        (ann) =>
          !q ||
          `${ann.title} ${ann.message} ${ann.category} ${ann.targetClass || ''} ${ann.targetSubject || ''}`
            .toLowerCase()
            .includes(q)
      ),
    [announcements, q]
  );

  const filteredSubjects = useMemo(
    () =>
      subjects.filter(
        (s) =>
          !q ||
          `${s.examName} ${s.subject} ${s.className} ${s.section}`
            .toLowerCase()
            .includes(q)
      ),
    [subjects, q]
  );

  const filteredPayslips = useMemo(
    () =>
      payslips.filter(
        (p) =>
          !q ||
          `${MONTH_NAMES[p.month]} ${p.year} ${p.status}`.toLowerCase().includes(q)
      ),
    [payslips, q]
  );

  // Handlers
  const openNewHappeningModal = () => {
    setEditingHappening(null);
    setHappeningForm({
      title: '',
      description: '',
      category: 'EVENT',
      eventDate: todayYmd(),
      externalMediaUrl: '',
      isPublished: true,
    });
    setHappeningFile(null);
    setHappeningFormError('');
    setHappeningModalOpen(true);
  };

  const openEditHappeningModal = (item) => {
    setEditingHappening(item);
    setHappeningForm({
      title: item.title || '',
      description: item.description || '',
      category: item.category || 'EVENT',
      eventDate: item.eventDate ? new Date(item.eventDate).toISOString().slice(0, 10) : '',
      externalMediaUrl: item.externalMediaUrl || '',
      isPublished: item.isPublished !== false,
    });
    setHappeningFile(null);
    setHappeningFormError('');
    setHappeningModalOpen(true);
  };

  const handleSaveHappening = async (e) => {
    e.preventDefault();
    setSavingHappening(true);
    setHappeningFormError('');
    try {
      if (editingHappening) {
        await staffApi.updateHappening(editingHappening.id, {
          ...happeningForm,
          file: happeningFile,
        });
        showToast('Happening updated.');
      } else {
        await staffApi.createHappening({ ...happeningForm, file: happeningFile });
        showToast('Campus happening published.');
      }
      setHappeningModalOpen(false);
      const res = await staffApi.listHappenings();
      setHappenings(res.data?.happenings || []);
    } catch (err) {
      setHappeningFormError(extractApiError(err, 'Unable to save happening.'));
    } finally {
      setSavingHappening(false);
    }
  };

  const handleConfirmDeleteHappening = async () => {
    if (!deleteHappeningTarget) return;
    try {
      await staffApi.deleteHappening(deleteHappeningTarget.id);
      setDeleteHappeningTarget(null);
      showToast('Happening removed.');
      const res = await staffApi.listHappenings();
      setHappenings(res.data?.happenings || []);
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to delete happening.'));
    }
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    if (!announcementForm.assignmentKey) {
      setAnnouncementFormError('Select an assigned class & subject.');
      return;
    }
    const [className, section, subject] = announcementForm.assignmentKey.split('::');
    setSavingAnnouncement(true);
    setAnnouncementFormError('');
    try {
      await staffApi.createAnnouncement({
        title: announcementForm.title,
        message: announcementForm.message,
        category: announcementForm.category,
        isPinned: announcementForm.isPinned,
        className,
        section,
        subject,
      });
      setAnnouncementModalOpen(false);
      setAnnouncementForm((p) => ({ ...p, title: '', message: '', isPinned: false }));
      showToast(`Announcement posted for Class ${className}-${section} (${subject}).`);
      const res = await staffApi.listAnnouncements();
      setAnnouncements(res.data?.announcements || []);
    } catch (err) {
      setAnnouncementFormError(extractApiError(err, 'Unable to post announcement.'));
    } finally {
      setSavingAnnouncement(false);
    }
  };

  const handleConfirmDeleteAnnouncement = async () => {
    if (!deleteAnnouncementTarget) return;
    try {
      await staffApi.deleteAnnouncement(deleteAnnouncementTarget.id);
      setDeleteAnnouncementTarget(null);
      showToast('Announcement deleted.');
      const res = await staffApi.listAnnouncements();
      setAnnouncements(res.data?.announcements || []);
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to delete announcement.'));
    }
  };

  const handleTogglePeriodOverride = async (slot) => {
    setTtBusyKey(slot.id);
    setGlobalError('');
    try {
      const nextStatus = slot.isTeacherAbsent ? 'NORMAL' : 'TEACHER_ABSENT';
      await staffApi.setTimetableOverride({
        timetableId: slot.id,
        date: ttDate,
        status: nextStatus,
        note: nextStatus === 'TEACHER_ABSENT' ? ttAbsentNote : null,
      });
      showToast(
        nextStatus === 'TEACHER_ABSENT'
          ? `Marked absent for P${slot.periodNumber} (Class ${slot.className}-${slot.section}).`
          : `Restored P${slot.periodNumber} (Class ${slot.className}-${slot.section}).`
      );
      await loadTimetable();
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to update class availability.'));
    } finally {
      setTtBusyKey('');
    }
  };

  const handleMarkDayAbsent = async () => {
    setTtBusyKey('DAY');
    setGlobalError('');
    try {
      const res = await staffApi.markDayAbsent({ date: ttDate, note: ttAbsentNote });
      showToast(res.message || 'Marked absent for all periods on selected date.');
      await loadTimetable();
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to mark full day absent.'));
    } finally {
      setTtBusyKey('');
    }
  };

  const handleClearDayAbsent = async () => {
    setTtBusyKey('CLEAR_DAY');
    setGlobalError('');
    try {
      const res = await staffApi.clearDayAbsent({ date: ttDate });
      showToast(res.message || 'Restored full-day schedule.');
      await loadTimetable();
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to clear absent notice.'));
    } finally {
      setTtBusyKey('');
    }
  };

  const handleSaveStudentAttendance = async () => {
    if (!selectedAttClassKey || attStudents.length === 0) return;
    const [className, section] = selectedAttClassKey.split('::');
    setAttSaving(true);
    setAttError('');
    try {
      const records = attStudents.map((stu) => ({
        studentId: stu.id,
        status: attDrafts[stu.id]?.status || 'PRESENT',
        remarks: attDrafts[stu.id]?.remarks || '',
      }));
      const res = await staffApi.bulkMarkStudentAttendance({
        date: attDate,
        className,
        section,
        records,
      });
      showToast(res.message || `Saved attendance for Class ${className}-${section}.`);
      await loadAttRoster();
    } catch (err) {
      setAttError(extractApiError(err, 'Failed to save attendance.'));
    } finally {
      setAttSaving(false);
    }
  };

  const openNewExamModal = () => {
    setEditingExam(null);
    const defaultKey = assignments[0]
      ? `${assignments[0].className}::${assignments[0].section}::${assignments[0].subject}`
      : '';
    setExamForm({
      assignmentKey: defaultKey,
      examName: '',
      examDate: todayYmd(),
      maxMarks: '100',
      startTime: '09:30',
      endTime: '11:30',
      roomNumber: '',
    });
    setExamFormError('');
    setExamModalOpen(true);
  };

  const openEditExamModal = (exam) => {
    setEditingExam(exam);
    setExamForm({
      assignmentKey: `${exam.className}::${exam.section}::${exam.subject}`,
      examName: exam.examName || '',
      examDate: exam.examDate ? new Date(exam.examDate).toISOString().slice(0, 10) : todayYmd(),
      maxMarks: String(exam.maxMarks ?? 100),
      startTime: exam.startTime || '',
      endTime: exam.endTime || '',
      roomNumber: exam.roomNumber || '',
    });
    setExamFormError('');
    setExamModalOpen(true);
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    setSavingExam(true);
    setExamFormError('');
    try {
      if (editingExam) {
        await staffApi.updateMarkSubject(editingExam.id, {
          examName: examForm.examName,
          examDate: examForm.examDate,
          maxMarks: Number(examForm.maxMarks),
          startTime: examForm.startTime,
          endTime: examForm.endTime,
          roomNumber: examForm.roomNumber,
        });
        showToast('Exam details updated.');
      } else {
        const [className, section, subject] = examForm.assignmentKey.split('::');
        if (!className || !section || !subject) {
          setExamFormError('Select one of your assigned classes/subjects.');
          setSavingExam(false);
          return;
        }
        const created = await staffApi.createMarkSubject({
          className,
          section,
          subject,
          examName: examForm.examName,
          examDate: examForm.examDate,
          maxMarks: Number(examForm.maxMarks),
          startTime: examForm.startTime,
          endTime: examForm.endTime,
          roomNumber: examForm.roomNumber,
        });
        const newId = created.data?.subject?.id || created.data?.subjectExam?.id;
        if (newId) setSelectedExamId(newId);
        showToast('Exam subject schedule created.');
      }
      setExamModalOpen(false);
      const listRes = await staffApi.listMarkSubjects();
      setSubjects(listRes.data?.subjects || []);
      await loadMarksEntries();
    } catch (err) {
      setExamFormError(extractApiError(err, 'Unable to save exam schedule.'));
    } finally {
      setSavingExam(false);
    }
  };

  const handleSaveMarksBulk = async () => {
    if (!examScheduleInfo) return;
    const entries = [];
    for (const stu of markStudents) {
      const raw = String(marksDraft[stu.id]?.marksObtained ?? '').trim();
      if (raw === '') continue;
      const val = Number(raw);
      if (Number.isNaN(val) || val < 0 || val > Number(examScheduleInfo.maxMarks)) {
        setGlobalError(
          `Marks for ${stu.firstName} ${stu.lastName} must be between 0 and ${examScheduleInfo.maxMarks}.`
        );
        return;
      }
      entries.push({
        studentId: stu.id,
        marksObtained: val,
        remarks: marksDraft[stu.id]?.remarks || '',
      });
    }
    if (entries.length === 0) {
      setGlobalError('Enter marks for at least one student before saving.');
      return;
    }

    setSavingMarks(true);
    setGlobalError('');
    try {
      const res = await staffApi.bulkSaveMarks({
        examScheduleId: examScheduleInfo.id,
        entries,
      });
      showToast(res.message || `Saved marks for ${entries.length} students.`);
      await loadMarksEntries();
      const listRes = await staffApi.listMarkSubjects();
      setSubjects(listRes.data?.subjects || []);
    } catch (err) {
      setGlobalError(extractApiError(err, 'Failed to save student marks.'));
    } finally {
      setSavingMarks(false);
    }
  };

  const handleOpenPayslip = async (id) => {
    setReceiptOpen(true);
    setReceiptLoading(true);
    setReceiptError('');
    setReceiptData(null);
    try {
      const res = await staffApi.getPayslipReceipt(id);
      setReceiptData(res.data || null);
    } catch (err) {
      setReceiptError(extractApiError(err, 'Unable to load payslip receipt.'));
    } finally {
      setReceiptLoading(false);
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    setSavingLeave(true);
    setLeaveFormError('');
    try {
      await staffApi.applyLeave(leaveForm);
      setLeaveModalOpen(false);
      setLeaveForm({
        leaveType: 'CASUAL',
        fromDate: todayYmd(),
        toDate: todayYmd(),
        reason: '',
      });
      showToast('Leave request submitted.');
      const [lvRes, dashRes] = await Promise.all([
        staffApi.listLeaves(),
        staffApi.getDashboard(),
      ]);
      setLeaves(lvRes.data?.leaves || []);
      setDashboard(dashRes.data || dashboard);
    } catch (err) {
      setLeaveFormError(extractApiError(err, 'Unable to submit leave application.'));
    } finally {
      setSavingLeave(false);
    }
  };

  const handleCancelLeave = async (id) => {
    try {
      await staffApi.cancelLeave(id);
      showToast('Pending leave cancelled.');
      const lvRes = await staffApi.listLeaves();
      setLeaves(lvRes.data?.leaves || []);
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to cancel leave.'));
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!docFile) {
      setDocFormError('Choose a PDF or image file (max 5 MB).');
      return;
    }
    setSavingDoc(true);
    setDocFormError('');
    try {
      await staffApi.uploadDocument({ ...docForm, file: docFile });
      setDocModalOpen(false);
      setDocForm({ title: '', documentType: 'CERTIFICATE' });
      setDocFile(null);
      showToast('Document uploaded securely.');
      const res = await staffApi.listDocuments();
      setDocuments(res.data?.documents || []);
    } catch (err) {
      setDocFormError(extractApiError(err, 'Unable to upload document.'));
    } finally {
      setSavingDoc(false);
    }
  };

  const handleViewDocument = async (id) => {
    try {
      const res = await staffApi.getDocumentDownloadUrl(id);
      const url = res.data?.url;
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to generate secure file link.'));
    }
  };

  const handleDeleteDocument = async (id) => {
    try {
      await staffApi.deleteDocument(id);
      showToast('Document removed.');
      const res = await staffApi.listDocuments();
      setDocuments(res.data?.documents || []);
    } catch (err) {
      setGlobalError(extractApiError(err, 'Unable to remove document.'));
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setSavingTicket(true);
    setTicketFormError('');
    try {
      await staffApi.createSupportTicket(ticketForm);
      setTicketModalOpen(false);
      setTicketForm({ subject: '', category: 'HR', message: '' });
      showToast('Support ticket raised.');
      const res = await staffApi.listSupportTickets();
      setTickets(res.data?.tickets || []);
    } catch (err) {
      setTicketFormError(extractApiError(err, 'Unable to create support ticket.'));
    } finally {
      setSavingTicket(false);
    }
  };

  const scrollAuthorities = (dir) => {
    const el = authoritiesRailRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const staffInfo = dashboard?.staff || {};
  const ttDaySlots = timetableData?.selectedDateSchedule || [];
  const ttWeekSlots = timetableData?.weeklySchedule?.[ttWeekDay] || [];
  const eligibleClasses = eligibleInfo?.eligibleClasses || [];
  const weeklyFirstPeriods = eligibleInfo?.weeklyFirstPeriods || [];

  return (
    <div className="space-y-6 pb-24">
      {/* SECTION 1: Hero Summary & Quick Links */}
      <section id="staff-top" className="scroll-mt-24 space-y-4">
        <div className="prestige-card rounded-xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-xl font-bold tracking-tight text-[#0A2240]">
                  Welcome, {staffInfo.firstName || user?.name}
                </h1>
                <StatusBadge label="FACULTY PORTAL" tone="gold" />
              </div>
              <p className="font-tabular text-xs text-[#64748B]">
                Staff ID: {staffInfo.staffId || user?.staffId || user?.userId}
                {staffInfo.designation ? ` • ${staffInfo.designation}` : ''}
                {staffInfo.departmentName ? ` • ${staffInfo.departmentName}` : ''}
              </p>

              {assignments.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {assignments.slice(0, 8).map((a) => (
                    <span
                      key={a.id}
                      className="rounded-md border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-0.5 text-[11px] font-semibold text-[#8C6A22]"
                    >
                      {a.className}-{a.section} • {a.subject}
                    </span>
                  ))}
                  {assignments.length > 8 && (
                    <span className="text-[11px] font-medium text-[#64748B]">
                      +{assignments.length - 8} more
                    </span>
                  )}
                </div>
              ) : (
                <p className="pt-1 text-xs text-[#64748B]">
                  No subject allocations assigned yet — contact Administration for class allocation.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2 text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Today Classes
                </p>
                <p className="font-tabular text-sm font-bold text-[#0A2240]">
                  {dashboard?.todayClassesCount ?? ttDaySlots.length} Periods
                </p>
              </div>
              <div className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2 text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Latest Net Pay
                </p>
                <p className="font-tabular text-sm font-bold text-[#047857]">
                  {dashboard?.latestPayslip ? formatInr(dashboard.latestPayslip.netSalary) : '—'}
                </p>
              </div>
              <button
                type="button"
                disabled={refreshing}
                onClick={() => {
                  setRefreshing(true);
                  loadAllPortalData();
                  loadTimetable();
                  loadEligibleAttendance();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A2240] px-3.5 py-2.5 text-xs font-semibold text-[#E8CA7A] transition-colors hover:bg-[#13345E] disabled:opacity-60"
              >
                <ArrowsClockwise className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Quick Jump Pill Strip */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#F1F3F6] pt-3">
            {[
              { label: 'Happenings', sec: 'staff-feed', icon: Newspaper },
              { label: 'My Timetable', sec: 'staff-timetable', icon: Clock },
              { label: 'Class Attendance', sec: 'staff-attendance', icon: CheckSquare },
              { label: 'Student Marks', sec: 'staff-marks', icon: ClipboardText },
              { label: 'Salary & Payslips', sec: 'staff-hr', icon: Wallet },
              { label: 'Help & Support', sec: 'staff-support', icon: Question },
              { label: 'School Authorities', sec: 'staff-authorities', icon: UsersThree },
            ].map(({ label, sec, icon: Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => scrollToSection(sec, -88)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
              >
                <Icon className="h-3.5 w-3.5 text-[#8C6A22]" weight="duotone" />
                <span>{label}</span>
              </button>
            ))}

            <Link
              to="/staff/profile"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
            >
              <User className="h-3.5 w-3.5 text-[#0A2240]" weight="duotone" />
              <span>My Profile</span>
            </Link>
            <Link
              to="/staff/change-password"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
            >
              <LockKey className="h-3.5 w-3.5 text-[#0A2240]" weight="duotone" />
              <span>Password</span>
            </Link>
          </div>
        </div>

        {globalError && (
          <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]">
            {globalError}
          </div>
        )}
        {toast && (
          <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-medium text-[#047857]">
            {toast}
          </div>
        )}
      </section>

      {/* SECTION 2: Campus Happenings & Class Announcements */}
      <section id="staff-feed" className="scroll-mt-24 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <DashboardBlock
            title="Campus Happenings"
            icon={Newspaper}
            badge={filteredHappenings.length}
            heightClass="h-[410px]"
            headerRight={
              <select
                value={happeningCategory}
                onChange={(e) => setHappeningCategory(e.target.value)}
                className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] px-2 py-1 text-[11px] font-semibold text-[#0A2240] focus:border-[#C89B3C] focus:outline-none"
              >
                {HAPPENING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            }
            footer={
              <>
                <span className="text-[11px] text-[#64748B]">
                  Faculty &amp; Admin highlights
                </span>
                <button
                  type="button"
                  onClick={openNewHappeningModal}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-1 text-[11px] font-semibold text-[#E8CA7A] hover:bg-[#13345E]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Upload Happening</span>
                </button>
              </>
            }
          >
            {loading ? (
              <p className="py-10 text-center text-xs text-[#64748B]">Loading happenings...</p>
            ) : filteredHappenings.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No campus happenings matching current filter.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredHappenings.map((item) => {
                  const yt = getYoutubeEmbedUrl(item.externalMediaUrl);
                  return (
                    <article
                      key={item.id}
                      className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6]/70 p-3"
                    >
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge label={item.category} tone="gold" />
                          <StatusBadge
                            label={
                              item.isOwner
                                ? 'Posted by You'
                                : item.postedByRole === 'STAFF'
                                  ? `Staff: ${item.postedByName || 'Faculty'}`
                                  : 'Admin'
                            }
                            tone={item.isOwner ? 'success' : 'navy'}
                          />
                        </div>
                        <span className="font-tabular text-[10px] text-[#64748B]">
                          {formatDate(item.eventDate)}
                        </span>
                      </div>

                      {item.mediaType === 'IMAGE' && item.mediaUrl && (
                        <img
                          src={item.mediaUrl}
                          alt={item.title}
                          className="mb-2 h-36 w-full rounded-lg object-cover"
                        />
                      )}
                      {item.mediaType === 'VIDEO' && item.mediaUrl && (
                        <video controls className="mb-2 h-36 w-full rounded-lg bg-black">
                          <source src={item.mediaUrl} />
                        </video>
                      )}
                      {yt && !item.mediaUrl && (
                        <iframe
                          src={yt}
                          title={item.title}
                          className="mb-2 h-36 w-full rounded-lg"
                          allowFullScreen
                        />
                      )}

                      <h4 className="font-heading text-xs font-bold text-[#0A2240]">
                        {item.title}
                      </h4>
                      <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-[#334155]">
                        {item.description}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        {item.externalMediaUrl && !yt ? (
                          <a
                            href={item.externalMediaUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8C6A22] hover:underline"
                          >
                            <ArrowSquareOut className="h-3 w-3" />
                            <span>Reference Link</span>
                          </a>
                        ) : (
                          <span />
                        )}

                        {item.isOwner && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditHappeningModal(item)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E6E8EC] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0A2240] hover:border-[#C89B3C]"
                            >
                              <PencilSimple className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteHappeningTarget(item)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-semibold text-[#B91C1C]"
                            >
                              <Trash className="h-3 w-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </DashboardBlock>
        </div>

        <div className="lg:col-span-6">
          <DashboardBlock
            title="Class Announcements"
            icon={Megaphone}
            badge={filteredAnnouncements.length}
            heightClass="h-[410px]"
            footer={
              <>
                <span className="text-[11px] text-[#64748B]">
                  Strictly scoped to your assigned classes
                </span>
                <button
                  type="button"
                  disabled={assignments.length === 0}
                  onClick={() => {
                    setAnnouncementFormError('');
                    setAnnouncementModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-1 text-[11px] font-semibold text-[#E8CA7A] hover:bg-[#13345E] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Post Announcement</span>
                </button>
              </>
            }
          >
            {loading ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                Loading announcements...
              </p>
            ) : filteredAnnouncements.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No announcements found.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    className={`rounded-xl border p-3 ${
                      ann.isMine
                        ? 'border-[#E6D5A9] bg-[#FBF6EA]/50'
                        : 'border-[#E6E8EC] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge label={ann.category || 'GENERAL'} tone="info" />
                        {ann.targetClass && (
                          <StatusBadge
                            label={`Class ${ann.targetClass}${
                              ann.targetSubject ? ` • ${ann.targetSubject}` : ''
                            }`}
                            tone="gold"
                          />
                        )}
                      </div>
                      <span className="font-tabular shrink-0 text-[10px] text-[#64748B]">
                        {formatDate(ann.createdAt)}
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-xs font-bold text-[#0A2240]">{ann.title}</h4>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#334155]">
                      {ann.message}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-[#64748B]">
                      <span>
                        {ann.isMine
                          ? 'Posted by You'
                          : ann.postedByRole === 'ADMIN'
                            ? 'School Administration'
                            : ann.postedByName || 'Administration'}
                      </span>
                      {ann.isMine && (
                        <button
                          type="button"
                          onClick={() => setDeleteAnnouncementTarget(ann)}
                          className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] hover:underline"
                        >
                          <Trash className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>
      </section>

      {/* SECTION 3: My Timetable & First-Period Class Attendance */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: My Timetable & Class Availability */}
        <div id="staff-timetable" className="scroll-mt-24 lg:col-span-6">
          <DashboardBlock
            title="My Timetable & Availability"
            icon={Clock}
            badge={ttDaySlots.length}
            heightClass="h-[440px]"
            headerRight={
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={ttDate}
                  onChange={(e) => setTtDate(e.target.value)}
                  className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] px-2 py-1 text-[11px] text-[#0A2240]"
                />
                <div className="flex rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-0.5 text-[10px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setTtMode('day')}
                    className={`rounded-md px-2 py-0.5 ${
                      ttMode === 'day' ? 'bg-[#0A2240] text-[#E8CA7A]' : 'text-[#0A2240]'
                    }`}
                  >
                    Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setTtMode('week')}
                    className={`rounded-md px-2 py-0.5 ${
                      ttMode === 'week' ? 'bg-[#0A2240] text-[#E8CA7A]' : 'text-[#0A2240]'
                    }`}
                  >
                    Mon–Sat
                  </button>
                </div>
              </div>
            }
            footer={
              <>
                <span className="text-[11px] text-[#64748B]">
                  Students see &ldquo;Teacher Absent&rdquo; notice automatically
                </span>
                {ttMode === 'day' && ttDaySlots.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={ttBusyKey !== ''}
                      onClick={handleMarkDayAbsent}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[10px] font-semibold text-[#B91C1C] disabled:opacity-50"
                    >
                      <CalendarX className="h-3 w-3" />
                      <span>Mark Full Day Absent</span>
                    </button>
                    <button
                      type="button"
                      disabled={ttBusyKey !== ''}
                      onClick={handleClearDayAbsent}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[10px] font-semibold text-[#047857] disabled:opacity-50"
                    >
                      <CheckCircle className="h-3 w-3" />
                      <span>Restore Day</span>
                    </button>
                  </div>
                )}
              </>
            }
          >
            {ttMode === 'day' ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA]/60 px-2.5 py-1.5">
                  <span className="shrink-0 text-[10px] font-semibold text-[#8C6A22]">
                    Notice Note:
                  </span>
                  <input
                    type="text"
                    value={ttAbsentNote}
                    onChange={(e) => setTtAbsentNote(e.target.value)}
                    placeholder="Teacher Absent — Self Study"
                    className="w-full bg-transparent text-[11px] text-[#0A2240] focus:outline-none"
                  />
                </div>

                {ttLoading ? (
                  <p className="py-10 text-center text-xs text-[#64748B]">
                    Loading timetable...
                  </p>
                ) : ttDaySlots.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#64748B]">
                    No classes scheduled on {timetableData?.dayOfWeek || 'selected day'}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {ttDaySlots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs ${
                          slot.isTeacherAbsent
                            ? 'border-[#FECACA] bg-[#FEF2F2]/70'
                            : 'border-[#E6E8EC] bg-[#FAF9F6]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-tabular rounded bg-[#0A2240] px-1.5 py-0.5 text-[10px] font-bold text-[#E8CA7A]">
                              P{slot.periodNumber}
                            </span>
                            <span className="font-bold text-[#0A2240]">
                              Class {slot.className}-{slot.section} • {slot.subject}
                            </span>
                            {slot.isTeacherAbsent && (
                              <StatusBadge label="Absent" tone="danger" />
                            )}
                          </div>
                          <p className="font-tabular mt-1 text-[11px] text-[#64748B]">
                            {slot.startTime}–{slot.endTime}
                            {slot.roomNumber ? ` • Rm ${slot.roomNumber}` : ''}
                            {slot.isTeacherAbsent && slot.overrideNote
                              ? ` • ${slot.overrideNote}`
                              : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={ttBusyKey !== ''}
                          onClick={() => handleTogglePeriodOverride(slot)}
                          className={`shrink-0 rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${
                            slot.isTeacherAbsent
                              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                              : 'border-[#FECACA] bg-white text-[#B91C1C]'
                          }`}
                        >
                          {ttBusyKey === slot.id
                            ? '...'
                            : slot.isTeacherAbsent
                              ? 'Restore'
                              : 'Mark Absent'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1">
                  {SCHOOL_DAYS.map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setTtWeekDay(d.key)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        ttWeekDay === d.key
                          ? 'bg-[#0A2240] text-[#E8CA7A]'
                          : 'bg-[#FAF9F6] text-[#0A2240]'
                      }`}
                    >
                      {d.short}
                    </button>
                  ))}
                </div>

                {ttWeekSlots.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#64748B]">
                    No classes scheduled on {ttWeekDay}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {ttWeekSlots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                          slot.isTeacherAbsent
                            ? 'border-[#FECACA] bg-[#FEF2F2]/60'
                            : 'border-[#E6E8EC] bg-[#FAF9F6]'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-[#0A2240]">
                            P{slot.periodNumber}: Class {slot.className}-{slot.section} •{' '}
                            {slot.subject}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {slot.roomNumber ? `Room ${slot.roomNumber}` : 'Classroom'}
                            {slot.isTeacherAbsent ? ' • Teacher Absent Notice Active' : ''}
                          </p>
                        </div>
                        <span className="font-tabular text-[11px] font-semibold text-[#8C6A22]">
                          {slot.startTime}–{slot.endTime}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </DashboardBlock>
        </div>

        {/* Right: First-Period Student Attendance */}
        <div id="staff-attendance" className="scroll-mt-24 lg:col-span-6">
          <DashboardBlock
            title="First-Period Class Attendance"
            icon={CheckSquare}
            badge={attStudents.length > 0 ? attStudents.length : eligibleClasses.length}
            heightClass="h-[440px]"
            headerRight={
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] px-2 py-1 text-[11px] text-[#0A2240]"
                />
                {eligibleClasses.length > 0 && (
                  <select
                    value={selectedAttClassKey}
                    onChange={(e) => setSelectedAttClassKey(e.target.value)}
                    className="rounded-lg border border-[#E6E8EC] bg-white px-2 py-1 text-[11px] font-semibold text-[#0A2240]"
                  >
                    {eligibleClasses.map((c) => {
                      const k = `${c.className}::${c.section}`;
                      return (
                        <option key={k} value={k}>
                          Class {c.className}-{c.section}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
            }
            footer={
              <>
                <span className="text-[11px] text-[#64748B]">
                  Authorized strictly via Period 1 Timetable
                </span>
                {attStudents.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = {};
                        attStudents.forEach((s) => {
                          next[s.id] = { status: 'PRESENT', remarks: attDrafts[s.id]?.remarks || '' };
                        });
                        setAttDrafts(next);
                      }}
                      className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[10px] font-semibold text-[#047857]"
                    >
                      All Present
                    </button>
                    <button
                      type="button"
                      disabled={attSaving}
                      onClick={handleSaveStudentAttendance}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-1 text-[11px] font-semibold text-[#E8CA7A] disabled:opacity-60"
                    >
                      <FloppyDisk className="h-3.5 w-3.5" />
                      <span>{attSaving ? 'Saving...' : 'Save Attendance'}</span>
                    </button>
                  </div>
                )}
              </>
            }
          >
            {attError && (
              <div className="mb-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                {attError}
              </div>
            )}

            {attLoading ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                Checking Period 1 schedule...
              </p>
            ) : eligibleClasses.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#E6D5A9] bg-[#FBF6EA]/60 p-5 text-center">
                <WarningCircle className="mx-auto h-8 w-8 text-[#B45309]" weight="duotone" />
                <p className="mt-2 text-xs font-bold text-[#0A2240]">
                  Not Scheduled for Period 1 on {eligibleInfo?.dayOfWeek || 'Selected Date'}
                </p>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Only the teacher assigned to Period 1 of a class can mark daily student attendance.
                </p>
                {weeklyFirstPeriods.length > 0 && (
                  <p className="mt-2 text-[11px] font-semibold text-[#8C6A22]">
                    Your Period 1 days:{' '}
                    {weeklyFirstPeriods
                      .map((p) => `${p.dayOfWeek.slice(0, 3)} (${p.className}-${p.section})`)
                      .join(' • ')}
                  </p>
                )}
              </div>
            ) : attStudents.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No active students found in this class/section.
              </p>
            ) : (
              <div className="space-y-2">
                {attStudents.map((stu) => {
                  const status = attDrafts[stu.id]?.status || 'PRESENT';
                  return (
                    <div
                      key={stu.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#0A2240]">
                          {stu.firstName} {stu.lastName}
                        </p>
                        <p className="font-tabular text-[10px] text-[#64748B]">
                          Roll {stu.rollNumber} • {stu.studentCode}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {ATTENDANCE_OPTIONS.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() =>
                              setAttDrafts((prev) => ({
                                ...prev,
                                [stu.id]: { ...prev[stu.id], status: opt.key },
                              }))
                            }
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                              status === opt.key
                                ? opt.activeClass
                                : 'border-[#E6E8EC] bg-white text-[#64748B]'
                            }`}
                          >
                            {opt.short}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </DashboardBlock>
        </div>
      </section>

      {/* SECTION 4: Full-Width Subject Marks Management */}
      <section id="staff-marks" className="scroll-mt-24">
        <DashboardBlock
          title="Student Marks & Subject Assessments"
          icon={ClipboardText}
          badge={filteredSubjects.length}
          heightClass="min-h-[460px] lg:h-[460px]"
          footer={
            <>
              <span className="text-[11px] text-[#64748B]">
                Protected by Teacher Subject Allocation — edit marks &amp; exam headers inline
              </span>
              <div className="flex items-center gap-2">
                {examScheduleInfo && (
                  <button
                    type="button"
                    onClick={() => openEditExamModal(examScheduleInfo)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6E8EC] bg-white px-3 py-1 text-[11px] font-semibold text-[#0A2240] hover:border-[#C89B3C]"
                  >
                    <PencilSimple className="h-3.5 w-3.5" />
                    <span>Edit Exam</span>
                  </button>
                )}
                {examScheduleInfo && markStudents.length > 0 && (
                  <button
                    type="button"
                    disabled={savingMarks}
                    onClick={handleSaveMarksBulk}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0A2240] px-3.5 py-1 text-[11px] font-semibold text-[#E8CA7A] hover:bg-[#13345E] disabled:opacity-60"
                  >
                    <FloppyDisk className="h-3.5 w-3.5" />
                    <span>{savingMarks ? 'Saving...' : 'Save / Update Marks'}</span>
                  </button>
                )}
              </div>
            </>
          }
          headerRight={
            <button
              type="button"
              disabled={assignments.length === 0}
              onClick={openNewExamModal}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-1 text-[11px] font-semibold text-[#E8CA7A] hover:bg-[#13345E] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Exam / Subject</span>
            </button>
          }
        >
          {assignments.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#64748B]">
              No subject assignments found for your account yet. Contact School Administration.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:h-full lg:grid-cols-12">
              {/* Left list of subject exams */}
              <div
                data-lenis-prevent
                className="custom-scrollbar max-h-[220px] space-y-2 overflow-y-auto overscroll-contain pr-1 lg:col-span-4 lg:max-h-none"
              >
                {filteredSubjects.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#64748B]">
                    No exams created yet. Click &ldquo;Add Exam / Subject&rdquo;.
                  </p>
                ) : (
                  filteredSubjects.map((ex) => {
                    const active = ex.id === selectedExamId;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setSelectedExamId(ex.id)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[#C89B3C] bg-[#FBF6EA]'
                            : 'border-[#E6E8EC] bg-[#FAF9F6] hover:border-[#C89B3C]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading text-xs font-bold text-[#0A2240]">
                            {ex.subject}
                          </span>
                          <span className="font-tabular text-[10px] font-semibold text-[#8C6A22]">
                            Class {ex.className}-{ex.section}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-medium text-[#334155]">
                          {ex.examName}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#64748B]">
                          <span className="font-tabular">{formatDate(ex.examDate)}</span>
                          <span className="font-tabular">
                            Max {ex.maxMarks} • {ex._count?.results || 0} entered
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Right editable student mark sheet */}
              <div
                data-lenis-prevent
                className="custom-scrollbar overflow-x-auto overflow-y-auto overscroll-contain rounded-xl border border-[#E6E8EC] bg-white p-3 lg:col-span-8"
              >
                {!selectedExamId ? (
                  <p className="py-16 text-center text-xs text-[#64748B]">
                    Select a subject exam from the left to enter or edit marks.
                  </p>
                ) : marksLoading ? (
                  <p className="py-16 text-center text-xs text-[#64748B]">
                    Loading class roster...
                  </p>
                ) : markStudents.length === 0 ? (
                  <p className="py-16 text-center text-xs text-[#64748B]">
                    No active students enrolled in this class &amp; section.
                  </p>
                ) : (
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-[#E6E8EC] text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                      <tr>
                        <th className="py-2 pr-2">Roll / Code</th>
                        <th className="py-2 pr-2">Student Name</th>
                        <th className="py-2 pr-2">
                          Marks (/ {examScheduleInfo?.maxMarks ?? 100})
                        </th>
                        <th className="py-2 pr-2">Grade</th>
                        <th className="py-2">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F3F6]">
                      {markStudents.map((stu) => {
                        const val = marksDraft[stu.id]?.marksObtained ?? '';
                        const grade =
                          val !== ''
                            ? computePreviewGrade(val, examScheduleInfo?.maxMarks)
                            : stu.grade || '—';
                        return (
                          <tr key={stu.id} className="hover:bg-[#FAF9F6]">
                            <td className="font-tabular py-2 pr-2 text-[11px] font-semibold text-[#0A2240]">
                              {stu.rollNumber}
                              <span className="block text-[10px] font-normal text-[#64748B]">
                                {stu.studentCode}
                              </span>
                            </td>
                            <td className="py-2 pr-2 font-medium text-[#0A2240]">
                              {stu.firstName} {stu.lastName}
                            </td>
                            <td className="py-2 pr-2">
                              <input
                                type="number"
                                min="0"
                                step="0.5"
                                max={examScheduleInfo?.maxMarks ?? 100}
                                value={val}
                                onChange={(e) =>
                                  setMarksDraft((p) => ({
                                    ...p,
                                    [stu.id]: { ...p[stu.id], marksObtained: e.target.value },
                                  }))
                                }
                                placeholder="0"
                                className="font-tabular w-24 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-xs focus:border-[#C89B3C] focus:outline-none"
                              />
                            </td>
                            <td className="font-tabular py-2 pr-2 font-bold text-[#8C6A22]">
                              {grade}
                            </td>
                            <td className="py-2">
                              <input
                                type="text"
                                value={marksDraft[stu.id]?.remarks || ''}
                                onChange={(e) =>
                                  setMarksDraft((p) => ({
                                    ...p,
                                    [stu.id]: { ...p[stu.id], remarks: e.target.value },
                                  }))
                                }
                                placeholder="Optional note"
                                className="w-full rounded-lg border border-[#E6E8EC] px-2.5 py-1 text-xs focus:border-[#C89B3C] focus:outline-none"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </DashboardBlock>
      </section>

      {/* SECTION 5: Salary & Payslips, My Leaves, My Documents */}
      <section id="staff-hr" className="scroll-mt-24 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
        {/* Salary & Payslips */}
        <div className="lg:col-span-4">
          <DashboardBlock
            title="Salary & Payslips"
            icon={Wallet}
            badge={filteredPayslips.length}
            heightClass="h-[360px]"
            footer={
              <Link
                to="/staff/payslips"
                className="text-[11px] font-semibold text-[#8C6A22] hover:underline"
              >
                View Full Payslip Archive →
              </Link>
            }
          >
            {filteredPayslips.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No generated payslips available yet.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredPayslips.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0A2240]">
                        {MONTH_NAMES[p.month]} {p.year}
                      </p>
                      <p className="font-tabular text-[11px] font-semibold text-[#047857]">
                        Net: {formatInr(p.netSalary)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge label={p.status} tone={statusTone(p.status)} />
                      <button
                        type="button"
                        onClick={() => handleOpenPayslip(p.id)}
                        className="rounded-lg bg-[#0A2240] px-2.5 py-1 text-[10px] font-semibold text-[#E8CA7A]"
                      >
                        Receipt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>

        {/* My Leaves */}
        <div className="lg:col-span-4">
          <DashboardBlock
            title="My Leaves"
            icon={Calendar}
            badge={leaves.length}
            heightClass="h-[360px]"
            footer={
              <>
                <span className="font-tabular text-[11px] text-[#64748B]">
                  Pending: {leaves.filter((l) => l.status === 'PENDING').length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLeaveFormError('');
                    setLeaveModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-1 text-[11px] font-semibold text-[#E8CA7A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Apply Leave</span>
                </button>
              </>
            }
          >
            {leaves.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No leave requests submitted yet.
              </p>
            ) : (
              <div className="space-y-2">
                {leaves.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0A2240]">
                        {l.leaveType} ({l.totalDays}d)
                      </span>
                      <StatusBadge label={l.status} tone={statusTone(l.status)} />
                    </div>
                    <p className="font-tabular mt-0.5 text-[11px] text-[#64748B]">
                      {formatDate(l.fromDate)} – {formatDate(l.toDate)}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] text-[#334155]">{l.reason}</p>
                    {l.status === 'PENDING' && (
                      <div className="mt-1.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleCancelLeave(l.id)}
                          className="text-[10px] font-semibold text-[#B91C1C] hover:underline"
                        >
                          Cancel Request
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>

        {/* My Documents */}
        <div className="md:col-span-2 lg:col-span-4">
          <DashboardBlock
            title="My Documents"
            icon={FileText}
            badge={documents.length}
            heightClass="h-[360px]"
            footer={
              <>
                <span className="text-[11px] text-[#64748B]">PDF / JPG / PNG (max 5 MB)</span>
                <button
                  type="button"
                  onClick={() => {
                    setDocFormError('');
                    setDocFile(null);
                    setDocModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-1 text-[11px] font-semibold text-[#E8CA7A]"
                >
                  <UploadSimple className="h-3.5 w-3.5" />
                  <span>Upload</span>
                </button>
              </>
            }
          >
            {documents.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No documents uploaded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#0A2240]">{doc.title}</p>
                      <p className="text-[10px] text-[#64748B]">{doc.documentType}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleViewDocument(doc.id)}
                        className="rounded-md border border-[#E6E8EC] bg-white px-2 py-1 text-[10px] font-semibold text-[#0A2240] hover:border-[#C89B3C]"
                        title="Open Document"
                      >
                        <DownloadSimple className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-1 text-[10px] font-semibold text-[#B91C1C]"
                        title="Delete Document"
                      >
                        <Trash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>
      </section>

      {/* SECTION 6: Help & Support + School Holidays */}
      <section id="staff-support" className="scroll-mt-24 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <DashboardBlock
            title="Help & Support"
            icon={Question}
            badge={tickets.length}
            heightClass="h-[340px]"
            footer={
              <>
                <span className="text-[11px] text-[#64748B]">
                  Live two-way communication with Admin
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTicketFormError('');
                    setTicketModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-1 text-[11px] font-semibold text-[#E8CA7A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Raise Ticket</span>
                </button>
              </>
            }
          >
            {tickets.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No support tickets raised yet.
              </p>
            ) : (
              <div className="space-y-2">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge label={t.category} tone="gold" />
                        <StatusBadge label={t.status} tone={statusTone(t.status)} />
                      </div>
                      <p className="mt-1 truncate font-bold text-[#0A2240]">{t.subject}</p>
                      <p className="line-clamp-1 text-[11px] text-[#64748B]">{t.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setChatTicket(t)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E6E8EC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0A2240] hover:border-[#C89B3C]"
                    >
                      <ChatCircleText className="h-3.5 w-3.5" />
                      <span>Open Chat</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>

        <div className="lg:col-span-5">
          <DashboardBlock
            title="School Holidays Calendar"
            icon={CalendarCheck}
            badge={holidays.length}
            heightClass="h-[340px]"
            headerRight={
              <select
                value={holidayYear}
                onChange={(e) => setHolidayYear(Number(e.target.value))}
                className="font-tabular rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] px-2 py-1 text-[11px] font-semibold text-[#0A2240]"
              >
                {[holidayYear - 1, holidayYear, holidayYear + 1].map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            }
          >
            {holidays.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No holidays recorded for {holidayYear}.
              </p>
            ) : (
              <div className="space-y-2">
                {holidays.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0A2240]">{h.title}</p>
                      {h.description && (
                        <p className="text-[11px] text-[#64748B]">{h.description}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-tabular text-[11px] font-semibold text-[#8C6A22]">
                        {formatDate(h.date)}
                      </p>
                      <StatusBadge label={h.type || 'HOLIDAY'} tone="navy" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardBlock>
        </div>
      </section>

      {/* SECTION 7: Know Your School Authorities Carousel */}
      <section id="staff-authorities" className="scroll-mt-24">
        <div className="prestige-card rounded-xl p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] text-[#0A2240]">
                <ChalkboardTeacher className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
              </span>
              <div>
                <h2 className="font-heading text-sm font-bold text-[#0A2240]">
                  Know Your School Authorities
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  Academic leadership, administration &amp; campus coordination contacts
                </p>
              </div>
            </div>

            {authorities.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollAuthorities(-1)}
                  className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-1.5 text-[#0A2240] hover:border-[#C89B3C]"
                  aria-label="Scroll left"
                >
                  <CaretLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollAuthorities(1)}
                  className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-1.5 text-[#0A2240] hover:border-[#C89B3C]"
                  aria-label="Scroll right"
                >
                  <CaretRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {authorities.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#64748B]">
              School authority directory has not been configured yet.
            </p>
          ) : (
            <div
              ref={authoritiesRailRef}
              className="custom-scrollbar flex gap-4 overflow-x-auto overflow-y-hidden touch-pan-x pb-2 scroll-smooth"
            >
              {authorities.map((auth) => (
                <div
                  key={auth.id}
                  className="w-64 shrink-0 rounded-xl border border-[#E6E8EC] bg-[#FAF9F6] p-4"
                >
                  <div className="flex items-center gap-3">
                    {auth.photoUrl ? (
                      <img
                        src={auth.photoUrl}
                        alt={auth.name}
                        className="h-12 w-12 rounded-full border-2 border-[#C89B3C] object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#C89B3C] bg-[#0A2240] text-xs font-bold text-[#E8CA7A]">
                        {String(auth.name || 'RMS')
                          .split(' ')
                          .slice(0, 2)
                          .map((p) => p[0])
                          .join('')}
                      </div>
                    )}
                    <div className="min-w-0">
                      <StatusBadge label={auth.roleBadge} tone="gold" />
                      <h4 className="mt-1 truncate text-xs font-bold text-[#0A2240]">
                        {auth.name}
                      </h4>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] font-medium text-[#334155]">
                    {auth.designation}
                  </p>
                  {auth.department && (
                    <p className="text-[10px] text-[#64748B]">{auth.department}</p>
                  )}
                  <div className="mt-2.5 space-y-1 text-[10px] text-[#64748B]">
                    {auth.phone && (
                      <p className="font-tabular flex items-center gap-1.5">
                        <Phone className="h-3 w-3 text-[#8C6A22]" />
                        <span>{auth.phone}</span>
                      </p>
                    )}
                    {auth.email && (
                      <p className="flex items-center gap-1.5 truncate">
                        <EnvelopeSimple className="h-3 w-3 shrink-0 text-[#8C6A22]" />
                        <span className="truncate">{auth.email}</span>
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTicketForm({
                        subject: `Query for ${auth.roleBadge}: ${auth.name}`,
                        category: 'HR',
                        message: '',
                      });
                      setTicketFormError('');
                      setTicketModalOpen(true);
                    }}
                    className="mt-3 w-full rounded-lg border border-[#E6D5A9] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                  >
                    Contact / Raise Query
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* MODALS */}
      {/* Upload / Edit Happening Modal */}
      <ModalShell
        isOpen={happeningModalOpen}
        onClose={() => setHappeningModalOpen(false)}
        title={editingHappening ? 'Edit Happening' : 'Upload Campus Happening'}
      >
        <form onSubmit={handleSaveHappening} className="space-y-3">
          {happeningFormError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {happeningFormError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Title</label>
            <input
              type="text"
              required
              minLength={3}
              value={happeningForm.title}
              onChange={(e) => setHappeningForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Category</label>
              <select
                value={happeningForm.category}
                onChange={(e) => setHappeningForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              >
                {HAPPENING_FORM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Event Date</label>
              <input
                type="date"
                value={happeningForm.eventDate}
                onChange={(e) => setHappeningForm((p) => ({ ...p, eventDate: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Description</label>
            <textarea
              required
              rows={3}
              value={happeningForm.description}
              onChange={(e) => setHappeningForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Image / Video Attachment (max 15 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              onChange={(e) => setHappeningFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#64748B] file:mr-2 file:rounded-lg file:border-0 file:bg-[#0A2240] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#E8CA7A]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              External / YouTube URL (Optional)
            </label>
            <input
              type="url"
              value={happeningForm.externalMediaUrl}
              onChange={(e) =>
                setHappeningForm((p) => ({ ...p, externalMediaUrl: e.target.value }))
              }
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHappeningModalOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingHappening}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-[#E8CA7A] disabled:opacity-60"
            >
              {savingHappening ? 'Saving...' : editingHappening ? 'Update' : 'Publish'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteHappeningTarget)}
        title="Delete Happening"
        message={`Delete "${deleteHappeningTarget?.title || 'this happening'}"?`}
        confirmLabel="Delete"
        onClose={() => setDeleteHappeningTarget(null)}
        onConfirm={handleConfirmDeleteHappening}
      />

      {/* Scoped Class Announcement Modal */}
      <ModalShell
        isOpen={announcementModalOpen}
        onClose={() => setAnnouncementModalOpen(false)}
        title="Post Class Announcement"
      >
        <form onSubmit={handleCreateAnnouncement} className="space-y-3">
          {announcementFormError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {announcementFormError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Assigned Class &amp; Subject
            </label>
            <select
              required
              value={announcementForm.assignmentKey}
              onChange={(e) =>
                setAnnouncementForm((p) => ({ ...p, assignmentKey: e.target.value }))
              }
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            >
              {assignments.map((a) => {
                const k = `${a.className}::${a.section}::${a.subject}`;
                return (
                  <option key={a.id} value={k}>
                    Class {a.className}-{a.section} — {a.subject}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Category</label>
              <select
                value={announcementForm.category}
                onChange={(e) =>
                  setAnnouncementForm((p) => ({ ...p, category: e.target.value }))
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              >
                {ANNOUNCEMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#0A2240]">
                <input
                  type="checkbox"
                  checked={announcementForm.isPinned}
                  onChange={(e) =>
                    setAnnouncementForm((p) => ({ ...p, isPinned: e.target.checked }))
                  }
                />
                <span>Pin notice at top</span>
              </label>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Title</label>
            <input
              type="text"
              required
              minLength={2}
              value={announcementForm.title}
              onChange={(e) => setAnnouncementForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Message</label>
            <textarea
              required
              rows={3}
              value={announcementForm.message}
              onChange={(e) => setAnnouncementForm((p) => ({ ...p, message: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAnnouncementModalOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAnnouncement}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-[#E8CA7A] disabled:opacity-60"
            >
              {savingAnnouncement ? 'Posting...' : 'Post Notice'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteAnnouncementTarget)}
        title="Delete Announcement"
        message={`Delete "${deleteAnnouncementTarget?.title || 'this announcement'}"?`}
        confirmLabel="Delete"
        onClose={() => setDeleteAnnouncementTarget(null)}
        onConfirm={handleConfirmDeleteAnnouncement}
      />

      {/* Add / Edit Subject Exam Modal */}
      <ModalShell
        isOpen={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        title={editingExam ? 'Edit Exam Details' : 'Create Subject Exam'}
      >
        <form onSubmit={handleSaveExam} className="space-y-3">
          {examFormError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {examFormError}
            </div>
          )}
          {!editingExam && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                Assigned Class &amp; Subject
              </label>
              <select
                required
                value={examForm.assignmentKey}
                onChange={(e) => setExamForm((p) => ({ ...p, assignmentKey: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              >
                {assignments.map((a) => {
                  const k = `${a.className}::${a.section}::${a.subject}`;
                  return (
                    <option key={a.id} value={k}>
                      Class {a.className}-{a.section} — {a.subject}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Exam Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Unit Test 2 / Mid Term"
              value={examForm.examName}
              onChange={(e) => setExamForm((p) => ({ ...p, examName: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Exam Date</label>
              <input
                type="date"
                required
                value={examForm.examDate}
                onChange={(e) => setExamForm((p) => ({ ...p, examDate: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Max Marks</label>
              <input
                type="number"
                required
                min="1"
                max="1000"
                value={examForm.maxMarks}
                onChange={(e) => setExamForm((p) => ({ ...p, maxMarks: e.target.value }))}
                className="font-tabular w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Start</label>
              <input
                type="text"
                value={examForm.startTime}
                onChange={(e) => setExamForm((p) => ({ ...p, startTime: e.target.value }))}
                placeholder="09:30"
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">End</label>
              <input
                type="text"
                value={examForm.endTime}
                onChange={(e) => setExamForm((p) => ({ ...p, endTime: e.target.value }))}
                placeholder="11:30"
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Room</label>
              <input
                type="text"
                value={examForm.roomNumber}
                onChange={(e) => setExamForm((p) => ({ ...p, roomNumber: e.target.value }))}
                placeholder="104"
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setExamModalOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingExam}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-[#E8CA7A] disabled:opacity-60"
            >
              {savingExam ? 'Saving...' : editingExam ? 'Save Changes' : 'Create Exam'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Apply Leave Modal */}
      <ModalShell
        isOpen={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        title="Apply for Leave"
      >
        <form onSubmit={handleApplyLeave} className="space-y-3">
          {leaveFormError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {leaveFormError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Leave Type</label>
            <select
              value={leaveForm.leaveType}
              onChange={(e) => setLeaveForm((p) => ({ ...p, leaveType: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            >
              {LEAVE_TYPES.map((lt) => (
                <option key={lt} value={lt}>
                  {lt}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">From Date</label>
              <input
                type="date"
                required
                value={leaveForm.fromDate}
                onChange={(e) => setLeaveForm((p) => ({ ...p, fromDate: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0A2240]">To Date</label>
              <input
                type="date"
                required
                value={leaveForm.toDate}
                onChange={(e) => setLeaveForm((p) => ({ ...p, toDate: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Reason</label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={leaveForm.reason}
              onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLeaveModalOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingLeave}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-[#E8CA7A]"
            >
              {savingLeave ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Upload Document Modal */}
      <ModalShell
        isOpen={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        title="Upload Personal Document"
      >
        <form onSubmit={handleUploadDocument} className="space-y-3">
          {docFormError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {docFormError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Title</label>
            <input
              type="text"
              required
              minLength={2}
              value={docForm.title}
              onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
              Document Type
            </label>
            <select
              value={docForm.documentType}
              onChange={(e) => setDocForm((p) => ({ ...p, documentType: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            >
              {DOC_TYPES.map((dt) => (
                <option key={dt} value={dt}>
                  {dt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">File</label>
            <input
              type="file"
              required
              accept="application/pdf,image/jpeg,image/png"
              onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#64748B] file:mr-2 file:rounded-lg file:border-0 file:bg-[#0A2240] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#E8CA7A]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDocModalOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingDoc}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-[#E8CA7A]"
            >
              {savingDoc ? 'Uploading...' : 'Upload Document'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Raise Support Ticket Modal */}
      <ModalShell
        isOpen={ticketModalOpen}
        onClose={() => setTicketModalOpen(false)}
        title="Raise Support Ticket"
      >
        <form onSubmit={handleCreateTicket} className="space-y-3">
          {ticketFormError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {ticketFormError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Category</label>
            <select
              value={ticketForm.category}
              onChange={(e) => setTicketForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            >
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Subject</label>
            <input
              type="text"
              required
              minLength={3}
              value={ticketForm.subject}
              onChange={(e) => setTicketForm((p) => ({ ...p, subject: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Message</label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={ticketForm.message}
              onChange={(e) => setTicketForm((p) => ({ ...p, message: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTicketModalOpen(false)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingTicket}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-[#E8CA7A]"
            >
              {savingTicket ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </ModalShell>

      <PayslipModal
        isOpen={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        receipt={receiptData}
        loading={receiptLoading}
        error={receiptError}
      />

      <TicketChatModal
        isOpen={Boolean(chatTicket)}
        onClose={() => setChatTicket(null)}
        ticket={chatTicket}
        currentUserRole="STAFF"
        fetchMessages={(id) => staffApi.listSupportTicketMessages(id)}
        postMessage={(id, payload) => staffApi.postSupportTicketMessage(id, payload)}
        onTicketUpdated={loadAllPortalData}
      />
    </div>
  );
}
