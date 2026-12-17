import { Navigate, Route, Routes } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Building,
  Bus,
  CalendarDays,
  ClipboardCheck,
  Clock,
  CreditCard,
  Download,
  FileText,
  FolderOpen,
  GraduationCap,
  Hash,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  Receipt,
  Umbrella,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { PortalLayout } from '../layouts/PortalLayout.jsx';
import { ProtectedRoute } from './ProtectedRoute.jsx';
import { UnifiedLoginPage } from '../pages/auth/UnifiedLoginPage.jsx';
import { DashboardHome } from '../pages/admin/DashboardHome.jsx';
import { SchoolProfilePage } from '../pages/admin/SchoolProfilePage.jsx';
import { NumberSeriesPage } from '../pages/admin/NumberSeriesPage.jsx';
import { DepartmentsPage } from '../pages/admin/DepartmentsPage.jsx';
import { EmployeesPage } from '../pages/admin/EmployeesPage.jsx';
import { StaffCredentialsPage } from '../pages/admin/StaffCredentialsPage.jsx';
import { AdminAttendancePage } from '../pages/admin/AdminAttendancePage.jsx';
import { HolidaysPage } from '../pages/admin/HolidaysPage.jsx';
import { AdminPayrollPage } from '../pages/admin/AdminPayrollPage.jsx';
import { AdminReportsPage } from '../pages/admin/AdminReportsPage.jsx';
import { AdminStudentsPage } from '../pages/admin/AdminStudentsPage.jsx';
import { AdminPaymentGatewayPage } from '../pages/admin/AdminPaymentGatewayPage.jsx';
import { AdminSupportPage } from '../pages/admin/AdminSupportPage.jsx';
import { AdminDownloadsPage } from '../pages/admin/AdminDownloadsPage.jsx';
import { AdminTransportPage } from '../pages/admin/AdminTransportPage.jsx';
import { AdminScholarshipsPage } from '../pages/admin/AdminScholarshipsPage.jsx';
import { StaffDashboard } from '../pages/staff/StaffDashboard.jsx';
import { StaffProfilePage } from '../pages/staff/StaffProfilePage.jsx';
import { StaffAttendancePage } from '../pages/staff/StaffAttendancePage.jsx';
import { StaffLeavesPage } from '../pages/staff/StaffLeavesPage.jsx';
import { StaffPayrollPage } from '../pages/staff/StaffPayrollPage.jsx';
import { StaffDocumentsPage } from '../pages/staff/StaffDocumentsPage.jsx';
import { StaffSupportPage } from '../pages/staff/StaffSupportPage.jsx';
import { StaffMarksPage } from '../pages/staff/StaffMarksPage.jsx';
import { StudentDashboard } from '../pages/student/StudentDashboard.jsx';
import { StudentProfilePage } from '../pages/student/StudentProfilePage.jsx';
import { StudentAttendancePage } from '../pages/student/StudentAttendancePage.jsx';
import { StudentFeesPage } from '../pages/student/StudentFeesPage.jsx';
import { StudentTimetablePage } from '../pages/student/StudentTimetablePage.jsx';
import { StudentExamsPage } from '../pages/student/StudentExamsPage.jsx';
import { StudentLeavesPage } from '../pages/student/StudentLeavesPage.jsx';
import { StudentNotificationsPage } from '../pages/student/StudentNotificationsPage.jsx';
import { StudentSupportPage } from '../pages/student/StudentSupportPage.jsx';
import { StudentTransportPage } from '../pages/student/StudentTransportPage.jsx';
import { StudentScholarshipsPage } from '../pages/student/StudentScholarshipsPage.jsx';
import { StudentMarksPage } from '../pages/student/StudentMarksPage.jsx';

const adminNavItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/school', label: 'School Profile', icon: Building },
  { to: '/admin/number-series', label: 'Number Series', icon: Hash },
  { to: '/admin/departments', label: 'Departments', icon: FolderOpen },
  { to: '/admin/employees', label: 'Employees', icon: Users },
  { to: '/admin/staff-credentials', label: 'Staff ID & Password', icon: KeyRound },
  { to: '/admin/attendance', label: 'Attendance', icon: Clock },
  { to: '/admin/holidays', label: 'Holidays', icon: Umbrella },
  { to: '/admin/payroll', label: 'Payroll', icon: Wallet },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/students', label: 'Students', icon: GraduationCap },
  { to: '/admin/transport', label: 'Transport', icon: Bus },
  { to: '/admin/scholarships', label: 'Scholarships', icon: Award },
  { to: '/admin/payment-gateway', label: 'Payment Gateway', icon: CreditCard },
  { to: '/admin/support', label: 'Help & Support', icon: HelpCircle },
  { to: '/admin/downloads', label: 'Downloads', icon: Download },
];

const staffNavItems = [
  { to: '/staff', label: 'Dashboard Overview', icon: LayoutDashboard, end: true },
  { to: '/staff/profile', label: 'Personal Information', icon: User },
  { to: '/staff/attendance', label: 'Attendance & Punch', icon: Clock },
  { to: '/staff/leaves', label: 'Leave Management', icon: CalendarDays },
  { to: '/staff/payslips', label: 'Salary & Payslip', icon: Wallet },
  { to: '/staff/documents', label: 'My Documents', icon: FileText },
  { to: '/staff/marks', label: 'Student Marks', icon: ClipboardCheck },
  { to: '/staff/support', label: 'Help & Support', icon: HelpCircle },
];

const studentNavItems = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/profile', label: 'My Profile', icon: User },
  { to: '/student/attendance', label: 'Attendance', icon: Clock },
  { to: '/student/fees', label: 'Fee Management', icon: Receipt },
  { to: '/student/transport', label: 'Facilities & Transport', icon: Bus },
  { to: '/student/scholarships', label: 'Scholarships', icon: Award },
  { to: '/student/timetable', label: 'Time Table', icon: CalendarDays },
  { to: '/student/exams', label: 'Examination', icon: BookOpen },
  { to: '/student/marks', label: 'My Marks', icon: ClipboardCheck },
  { to: '/student/leaves', label: 'Leave Application', icon: FileText },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/support', label: 'Help & Support', icon: HelpCircle },
];

export function AppRouter() {
  return (
    <Routes>
      {/* Unified Public Login Entry & Legacy Redirects */}
      <Route path="/" element={<UnifiedLoginPage />} />
      <Route path="/login" element={<UnifiedLoginPage />} />
      <Route path="/admin/login" element={<Navigate to="/" replace />} />
      <Route path="/staff/login" element={<Navigate to="/" replace />} />
      <Route path="/student/login" element={<Navigate to="/" replace />} />
      <Route path="/staff/register" element={<Navigate to="/" replace />} />
      <Route path="/staff/verify-otp" element={<Navigate to="/" replace />} />

      {/* Admin Portal (Strict ADMIN RBAC) */}
      <Route element={<ProtectedRoute allowedRole="ADMIN" />}>
        <Route
          path="/admin"
          element={<PortalLayout portalTitle="Admin Portal" navItems={adminNavItems} />}
        >
          <Route index element={<DashboardHome />} />
          <Route path="school" element={<SchoolProfilePage />} />
          <Route path="school-profile" element={<Navigate to="/admin/school" replace />} />
          <Route path="number-series" element={<NumberSeriesPage />} />
          <Route path="departments" element={<DepartmentsPage />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="staff-credentials" element={<StaffCredentialsPage />} />
          <Route path="attendance" element={<AdminAttendancePage />} />
          <Route path="holidays" element={<HolidaysPage />} />
          <Route path="payroll" element={<AdminPayrollPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="students" element={<AdminStudentsPage />} />
          <Route path="transport" element={<AdminTransportPage />} />
          <Route path="scholarships" element={<AdminScholarshipsPage />} />
          <Route path="payment-gateway" element={<AdminPaymentGatewayPage />} />
          <Route path="support" element={<AdminSupportPage />} />
          <Route path="downloads" element={<AdminDownloadsPage />} />
        </Route>
      </Route>

      {/* Staff Portal (Strict STAFF RBAC) */}
      <Route element={<ProtectedRoute allowedRole="STAFF" />}>
        <Route
          path="/staff"
          element={<PortalLayout portalTitle="Staff Portal" navItems={staffNavItems} />}
        >
          <Route index element={<StaffDashboard />} />
          <Route path="profile" element={<StaffProfilePage />} />
          <Route path="attendance" element={<StaffAttendancePage />} />
          <Route path="leaves" element={<StaffLeavesPage />} />
          <Route path="payslips" element={<StaffPayrollPage />} />
          <Route path="payroll" element={<Navigate to="/staff/payslips" replace />} />
          <Route path="documents" element={<StaffDocumentsPage />} />
          <Route path="marks" element={<StaffMarksPage />} />
          <Route path="support" element={<StaffSupportPage />} />
        </Route>
      </Route>

      {/* Student Portal (Strict STUDENT RBAC) */}
      <Route element={<ProtectedRoute allowedRole="STUDENT" />}>
        <Route
          path="/student"
          element={<PortalLayout portalTitle="Student Portal" navItems={studentNavItems} />}
        >
          <Route index element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route path="attendance" element={<StudentAttendancePage />} />
          <Route path="fees" element={<StudentFeesPage />} />
          <Route path="transport" element={<StudentTransportPage />} />
          <Route path="scholarships" element={<StudentScholarshipsPage />} />
          <Route path="timetable" element={<StudentTimetablePage />} />
          <Route path="exams" element={<StudentExamsPage />} />
          <Route path="marks" element={<StudentMarksPage />} />
          <Route path="leaves" element={<StudentLeavesPage />} />
          <Route path="notifications" element={<StudentNotificationsPage />} />
          <Route path="support" element={<StudentSupportPage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
