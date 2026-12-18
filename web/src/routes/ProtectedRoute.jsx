import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldWarning } from '@phosphor-icons/react';
import { HOME_ROUTE_BY_ROLE, useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute({ allowedRole }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6]">
        <div className="rounded-xl border border-[#E6E8EC] bg-white px-6 py-4 text-sm font-medium text-[#0A2240] shadow-xs">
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
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4">
        <div className="w-full max-w-md rounded-2xl border border-[#FECACA] bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF2F2] text-[#B91C1C]">
            <ShieldWarning className="h-6 w-6" weight="duotone" />
          </div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">403 — Access Denied</h1>
          <p className="mt-1.5 text-sm text-[#334155]">
            You are signed in as <span className="font-semibold">{user.role}</span> and cannot
            access the <span className="font-semibold">{allowedRole}</span> portal.
          </p>
          <Link
            to={portalHome}
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#0A2240] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#13345E]"
          >
            Return to My Portal
          </Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
