import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const LOGIN_ROUTE_BY_ROLE = {
  ADMIN: '/admin/login',
  STAFF: '/staff/login',
  STUDENT: '/student/login',
};

const HOME_ROUTE_BY_ROLE = {
  ADMIN: '/admin',
  STAFF: '/staff',
  STUDENT: '/student',
};

export function ProtectedRoute({ allowedRole }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="rounded-lg border border-slate-200 bg-white px-6 py-4 text-sm text-slate-600 shadow-xs">
          Verifying session...
        </div>
      </div>
    );
  }

  if (!user) {
    const targetLogin = LOGIN_ROUTE_BY_ROLE[allowedRole] || '/';
    return <Navigate to={targetLogin} replace state={{ from: location }} />;
  }

  if (allowedRole && user.role !== allowedRole) {
    const portalHome = HOME_ROUTE_BY_ROLE[user.role] || '/';
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">403 — Access Denied</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            You are signed in as <span className="font-medium">{user.role}</span> and cannot
            access the <span className="font-medium">{allowedRole}</span> portal.
          </p>
          <Link
            to={portalHome}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Return to My Portal
          </Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
