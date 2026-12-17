import { Navigate, Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  Building,
  CalendarDays,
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
  Lock,
  Receipt,
  Umbrella,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { PortalLayout } from '../layouts/PortalLayout.jsx';
import { ProtectedRoute } from './ProtectedRoute.jsx';
import { ModulePlaceholderPage } from '../components/ModulePlaceholderPage.jsx';
import { ProfileViewCard } from '../components/ProfileViewCard.jsx';
import { RoleSelectionPage } from '../pages/auth/RoleSelectionPage.jsx';
import { AdminLoginPage } from '../pages/auth/AdminLoginPage.jsx';
import { StaffLoginPage } from '../pages/auth/StaffLoginPage.jsx';
import { StaffRegisterPage } from '../pages/auth/StaffRegisterPage.jsx';
import { StaffVerifyOtpPage } from '../pages/auth/StaffVerifyOtpPage.jsx';
import { StudentLoginPage } from '../pages/auth/StudentLoginPage.jsx';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage.jsx';
import { StaffDashboardPage } from '../pages/staff/StaffDashboardPage.jsx';
import { StaffChangePasswordPage } from '../pages/staff/StaffChangePasswordPage.jsx';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage.jsx';

const adminNavItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/school-profile', label: 'School Profile', icon: Building },
  { to: '/admin/number-series', label: 'Number Series', icon: Hash },
  { to: '/admin/departments', label: 'Departments', icon: FolderOpen },
  { to: '/admin/employees', label: 'Employees', icon: Users },
  { to: '/admin/staff-credentials', label: 'Staff ID & Password', icon: KeyRound },
  { to: '/admin/attendance', label: 'Attendance', icon: Clock },
  { to: '/admin/holidays', label: 'Holidays', icon: Umbrella },
  { to: '/admin/payroll', label: 'Payroll', icon: Wallet },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/students', label: 'Students', icon: GraduationCap },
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
  { to: '/staff/support', label: 'Help & Support', icon: HelpCircle },
  { to: '/staff/change-password', label: 'Change Password', icon: Lock },
];

const studentNavItems = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/profile', label: 'My Profile', icon: User },
  { to: '/student/attendance', label: 'Attendance', icon: Clock },
  { to: '/student/fees', label: 'Fee Management', icon: Receipt },
  { to: '/student/timetable', label: 'Time Table', icon: CalendarDays },
  { to: '/student/exams', label: 'Examination', icon: BookOpen },
  { to: '/student/leaves', label: 'Leave Application', icon: FileText },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/support', label: 'Help & Support', icon: HelpCircle },
];

export function AppRouter() {
  return (
    <Routes>
      {/* Public Entry & Auth Routes */}
      <Route path="/" element={<RoleSelectionPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/staff/login" element={<StaffLoginPage />} />
      <Route path="/staff/register" element={<StaffRegisterPage />} />
      <Route path="/staff/verify-otp" element={<StaffVerifyOtpPage />} />
      <Route path="/student/login" element={<StudentLoginPage />} />

      {/* Admin Portal (Strict ADMIN RBAC) */}
      <Route element={<ProtectedRoute allowedRole="ADMIN" />}>
        <Route
          path="/admin"
          element={<PortalLayout portalTitle="Admin Portal" navItems={adminNavItems} />}
        >
          <Route index element={<AdminDashboardPage />} />
          <Route
            path="school-profile"
            element={
              <ModulePlaceholderPage
                title="School Profile"
                description="Manage institution profile, logo, academic year, and contact details."
                phase="Phase 2"
              />
            }
          />
          <Route
            path="number-series"
            element={
              <ModulePlaceholderPage
                title="Number Series"
                description="Configure auto-increment prefixes and padding for payslips, receipts, and tickets."
                phase="Phase 2"
              />
            }
          />
          <Route
            path="departments"
            element={
              <ModulePlaceholderPage
                title="Departments"
                description="Create and manage academic and administrative departments."
                phase="Phase 2"
              />
            }
          />
          <Route
            path="employees"
            element={
              <ModulePlaceholderPage
                title="Employees"
                description="Onboard staff, manage salary components, and verify profiles."
                phase="Phase 2"
              />
            }
          />
          <Route
            path="staff-credentials"
            element={
              <ModulePlaceholderPage
                title="Staff ID & Password"
                description="Manage staff account verification status and credential resets."
                phase="Phase 2"
              />
            }
          />
          <Route
            path="attendance"
            element={
              <ModulePlaceholderPage
                title="Staff Attendance"
                description="Review punch logs, approve attendance corrections, and monitor leaves."
                phase="Phase 3"
              />
            }
          />
          <Route
            path="holidays"
            element={
              <ModulePlaceholderPage
                title="Holidays"
                description="Maintain institutional holiday calendar and optional holidays."
                phase="Phase 2"
              />
            }
          />
          <Route
            path="payroll"
            element={
              <ModulePlaceholderPage
                title="Payroll"
                description="Generate monthly payroll runs, deductions, and mark payslips paid."
                phase="Phase 3"
              />
            }
          />
          <Route
            path="reports"
            element={
              <ModulePlaceholderPage
                title="Reports"
                description="View payroll summaries, attendance metrics, and fee collection reports."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="students"
            element={
              <ModulePlaceholderPage
                title="Students"
                description="Manage student admissions, class sections, attendance, and fee records."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="payment-gateway"
            element={
              <ModulePlaceholderPage
                title="Payment Gateway (Settings)"
                description="Configure UPI, bank details, QR code, and verify fee payment proofs."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="support"
            element={
              <ModulePlaceholderPage
                title="Help & Support"
                description="Respond to and resolve staff and student support tickets."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="downloads"
            element={
              <ModulePlaceholderPage
                title="Downloads"
                description="Export payslip registers, attendance sheets, and fee statements."
                phase="Phase 4"
              />
            }
          />
        </Route>
      </Route>

      {/* Staff Portal (Strict STAFF RBAC) */}
      <Route element={<ProtectedRoute allowedRole="STAFF" />}>
        <Route
          path="/staff"
          element={<PortalLayout portalTitle="Staff Portal" navItems={staffNavItems} />}
        >
          <Route index element={<StaffDashboardPage />} />
          <Route path="profile" element={<ProfileViewCard title="Personal Information" />} />
          <Route
            path="attendance"
            element={
              <ModulePlaceholderPage
                title="Attendance & Punch"
                description="Punch in/out with GPS coordinates and request attendance corrections."
                phase="Phase 3"
              />
            }
          />
          <Route
            path="leaves"
            element={
              <ModulePlaceholderPage
                title="Leave Management"
                description="Apply for staff leave and track admin approval status."
                phase="Phase 3"
              />
            }
          />
          <Route
            path="payslips"
            element={
              <ModulePlaceholderPage
                title="Salary & Payslip"
                description="View monthly salary breakdown and download payslips."
                phase="Phase 3"
              />
            }
          />
          <Route
            path="documents"
            element={
              <ModulePlaceholderPage
                title="My Documents"
                description="Upload and access your verified documents stored in cloud object storage."
                phase="Phase 3"
              />
            }
          />
          <Route
            path="support"
            element={
              <ModulePlaceholderPage
                title="Help & Support"
                description="Submit and track HR, payroll, or IT support tickets."
                phase="Phase 4"
              />
            }
          />
          <Route path="change-password" element={<StaffChangePasswordPage />} />
        </Route>
      </Route>

      {/* Student Portal (Strict STUDENT RBAC) */}
      <Route element={<ProtectedRoute allowedRole="STUDENT" />}>
        <Route
          path="/student"
          element={<PortalLayout portalTitle="Student Portal" navItems={studentNavItems} />}
        >
          <Route index element={<StudentDashboardPage />} />
          <Route path="profile" element={<ProfileViewCard title="My Profile" />} />
          <Route
            path="attendance"
            element={
              <ModulePlaceholderPage
                title="Attendance"
                description="View daily attendance status and monthly presence summary."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="fees"
            element={
              <ModulePlaceholderPage
                title="Fee Management"
                description="View fee dues, upload payment proof, and download verified receipts."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="timetable"
            element={
              <ModulePlaceholderPage
                title="Time Table"
                description="View weekly class schedule, subjects, teachers, and room numbers."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="exams"
            element={
              <ModulePlaceholderPage
                title="Examination"
                description="Check upcoming exam schedules and published marksheets."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="leaves"
            element={
              <ModulePlaceholderPage
                title="Leave Application"
                description="Submit student leave applications and track approval status."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="notifications"
            element={
              <ModulePlaceholderPage
                title="Notifications"
                description="Read school-wide and class-specific announcements."
                phase="Phase 4"
              />
            }
          />
          <Route
            path="support"
            element={
              <ModulePlaceholderPage
                title="Help & Support"
                description="Raise and track academic, fee, or portal support tickets."
                phase="Phase 4"
              />
            }
          />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
