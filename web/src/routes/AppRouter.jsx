import { Navigate, Route, Routes } from 'react-router-dom';
import { PortalLayout } from '../layouts/PortalLayout.jsx';
import { LoginPage } from '../pages/auth/LoginPage.jsx';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage.jsx';
import { StaffDashboardPage } from '../pages/staff/StaffDashboardPage.jsx';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage.jsx';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PortalLayout />}>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/staff" element={<StaffDashboardPage />} />
        <Route path="/student" element={<StudentDashboardPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Route>
    </Routes>
  );
}
