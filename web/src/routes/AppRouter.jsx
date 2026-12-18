import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminPortalLayout } from '../layouts/AdminPortalLayout.jsx';
import { StaffPortalLayout } from '../layouts/StaffPortalLayout.jsx';
import { StudentPortalLayout } from '../layouts/StudentPortalLayout.jsx';
import { ProtectedRoute } from './ProtectedRoute.jsx';
import { UnifiedLoginPage } from '../pages/auth/UnifiedLoginPage.jsx';
import { ChangePasswordPage } from '../pages/auth/ChangePasswordPage.jsx';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage.jsx';
import { AdminPayrollPage } from '../pages/admin/AdminPayrollPage.jsx';
import { AdminSupportPage } from '../pages/admin/AdminSupportPage.jsx';
import { AdminAuthoritiesPage } from '../pages/admin/AdminAuthoritiesPage.jsx';
import { AdminStudentsWorkspacePage } from '../pages/admin/workspaces/AdminStudentsWorkspacePage.jsx';
import { AdminTeachersWorkspacePage } from '../pages/admin/workspaces/AdminTeachersWorkspacePage.jsx';
import { AdminAcademicsWorkspacePage } from '../pages/admin/workspaces/AdminAcademicsWorkspacePage.jsx';
import { AdminFeesWorkspacePage } from '../pages/admin/workspaces/AdminFeesWorkspacePage.jsx';
import { AdminFacilitiesWorkspacePage } from '../pages/admin/workspaces/AdminFacilitiesWorkspacePage.jsx';
import { AdminFeedWorkspacePage } from '../pages/admin/workspaces/AdminFeedWorkspacePage.jsx';
import { AdminSettingsWorkspacePage } from '../pages/admin/workspaces/AdminSettingsWorkspacePage.jsx';
import { StaffSinglePagePortal } from '../pages/staff/StaffSinglePagePortal.jsx';
import { StaffProfilePage } from '../pages/staff/StaffProfilePage.jsx';
import { StaffHappeningsPage } from '../pages/staff/StaffHappeningsPage.jsx';
import { StaffTimetablePage } from '../pages/staff/StaffTimetablePage.jsx';
import { StaffStudentAttendancePage } from '../pages/staff/StaffStudentAttendancePage.jsx';
import { StaffLeavesPage } from '../pages/staff/StaffLeavesPage.jsx';
import { StaffPayrollPage } from '../pages/staff/StaffPayrollPage.jsx';
import { StaffDocumentsPage } from '../pages/staff/StaffDocumentsPage.jsx';
import { StaffSupportPage } from '../pages/staff/StaffSupportPage.jsx';
import { StaffMarksPage } from '../pages/staff/StaffMarksPage.jsx';
import { StaffAnnouncementsPage } from '../pages/staff/StaffAnnouncementsPage.jsx';
import { StudentSinglePagePortal } from '../pages/student/StudentSinglePagePortal.jsx';
import { StudentProfilePage } from '../pages/student/StudentProfilePage.jsx';
import { StudentAttendancePage } from '../pages/student/StudentAttendancePage.jsx';
import { StudentFeesPage } from '../pages/student/StudentFeesPage.jsx';
import { StudentFeeStatementPage } from '../pages/student/StudentFeeStatementPage.jsx';
import { StudentTimetablePage } from '../pages/student/StudentTimetablePage.jsx';
import { StudentExamsPage } from '../pages/student/StudentExamsPage.jsx';
import { StudentResultsPage } from '../pages/student/StudentResultsPage.jsx';
import { StudentLeavesPage } from '../pages/student/StudentLeavesPage.jsx';
import { StudentNotificationsPage } from '../pages/student/StudentNotificationsPage.jsx';
import { StudentSupportPage } from '../pages/student/StudentSupportPage.jsx';
import { StudentTransportPage } from '../pages/student/StudentTransportPage.jsx';
import { StudentScholarshipsPage } from '../pages/student/StudentScholarshipsPage.jsx';
import { StudentMarksPage } from '../pages/student/StudentMarksPage.jsx';
import { StudentHappeningsPage } from '../pages/student/StudentHappeningsPage.jsx';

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

      {/* Admin Portal (Strict ADMIN RBAC, Collapsible Modern Prestige Shell) */}
      <Route element={<ProtectedRoute allowedRole="ADMIN" />}>
        <Route path="/admin" element={<AdminPortalLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="students" element={<AdminStudentsWorkspacePage />} />
          <Route path="teachers" element={<AdminTeachersWorkspacePage />} />
          <Route path="academics" element={<AdminAcademicsWorkspacePage />} />
          <Route path="fees" element={<AdminFeesWorkspacePage />} />
          <Route path="facilities" element={<AdminFacilitiesWorkspacePage />} />
          <Route path="payroll" element={<AdminPayrollPage />} />
          <Route path="feed" element={<AdminFeedWorkspacePage />} />
          <Route path="support" element={<AdminSupportPage />} />
          <Route path="authorities" element={<AdminAuthoritiesPage />} />
          <Route path="settings" element={<AdminSettingsWorkspacePage />} />
          <Route path="change-password" element={<ChangePasswordPage />} />

          {/* Backward-Compatible Redirects */}
          <Route path="school" element={<Navigate to="/admin/settings?tab=school" replace />} />
          <Route path="school-profile" element={<Navigate to="/admin/settings?tab=school" replace />} />
          <Route path="departments" element={<Navigate to="/admin/settings?tab=departments" replace />} />
          <Route path="number-series" element={<Navigate to="/admin/settings?tab=numberSeries" replace />} />
          <Route path="employees" element={<Navigate to="/admin/teachers?tab=directory" replace />} />
          <Route path="teacher-subjects" element={<Navigate to="/admin/teachers?tab=subjects" replace />} />
          <Route path="staff-credentials" element={<Navigate to="/admin/teachers?tab=credentials" replace />} />
          <Route path="attendance" element={<Navigate to="/admin/teachers?tab=leaves" replace />} />
          <Route path="holidays" element={<Navigate to="/admin/feed?tab=holidays" replace />} />
          <Route path="happenings" element={<Navigate to="/admin/feed?tab=happenings" replace />} />
          <Route path="payment-gateway" element={<Navigate to="/admin/fees?tab=gateway" replace />} />
          <Route path="transport" element={<Navigate to="/admin/facilities?tab=transport" replace />} />
          <Route path="scholarships" element={<Navigate to="/admin/facilities?tab=scholarships" replace />} />
          <Route path="reports" element={<Navigate to="/admin" replace />} />
          <Route path="downloads" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>

      {/* Staff Portal (Strict STAFF RBAC, Unified Responsive Single-Page Portal) */}
      <Route element={<ProtectedRoute allowedRole="STAFF" />}>
        <Route path="/staff" element={<StaffPortalLayout />}>
          <Route index element={<StaffSinglePagePortal />} />
          <Route path="profile" element={<StaffProfilePage />} />
          <Route path="happenings" element={<StaffHappeningsPage />} />
          <Route path="timetable" element={<StaffTimetablePage />} />
          <Route path="student-attendance" element={<StaffStudentAttendancePage />} />
          <Route path="attendance" element={<Navigate to="/staff" replace />} />
          <Route path="leaves" element={<StaffLeavesPage />} />
          <Route path="payslips" element={<StaffPayrollPage />} />
          <Route path="payroll" element={<Navigate to="/staff/payslips" replace />} />
          <Route path="documents" element={<StaffDocumentsPage />} />
          <Route path="marks" element={<StaffMarksPage />} />
          <Route path="announcements" element={<StaffAnnouncementsPage />} />
          <Route path="support" element={<StaffSupportPage />} />
          <Route path="change-password" element={<ChangePasswordPage />} />
        </Route>
      </Route>

      {/* Student Portal (Strict STUDENT RBAC, Unified Responsive Single-Page Portal) */}
      <Route element={<ProtectedRoute allowedRole="STUDENT" />}>
        <Route path="/student" element={<StudentPortalLayout />}>
          <Route index element={<StudentSinglePagePortal />} />
          <Route path="happenings" element={<StudentHappeningsPage />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route path="attendance" element={<StudentAttendancePage />} />
          <Route path="fees" element={<StudentFeesPage />} />
          <Route path="fee-statements" element={<StudentFeeStatementPage />} />
          <Route path="transport" element={<StudentTransportPage />} />
          <Route path="scholarships" element={<StudentScholarshipsPage />} />
          <Route path="timetable" element={<StudentTimetablePage />} />
          <Route path="exams" element={<StudentExamsPage />} />
          <Route path="results" element={<StudentResultsPage />} />
          <Route path="marks" element={<StudentMarksPage />} />
          <Route path="leaves" element={<StudentLeavesPage />} />
          <Route path="notifications" element={<StudentNotificationsPage />} />
          <Route path="support" element={<StudentSupportPage />} />
          <Route path="change-password" element={<ChangePasswordPage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
