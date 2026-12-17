import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { HOME_ROUTE_BY_ROLE, useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute({ allowedRole }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FB]">
        <div className="rounded-xl border border-[#E5E9F2] bg-white px-6 py-4 text-sm font-medium text-[#0B2545] shadow-xs">
          Verifying session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  if (allowedRole && user.role !== allowedRole) {
    const portalHome = HOME_ROUTE_BY_ROLE[user.role] || '/';
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FB] px-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-[#0B2545]">403 — Access Denied</h1>
          <p className="mt-1.5 text-sm text-[#334155]">
            You are signed in as <span className="font-semibold">{user.role}</span> and cannot
            access the <span className="font-semibold">{allowedRole}</span> portal.
          </p>
          <Link
            to={portalHome}
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#0B2545] px-4 py-2 text-sm font-medium text-white hover:bg-[#123663]"
          >
            Return to My Portal
          </Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
