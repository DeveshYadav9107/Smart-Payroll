import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { extractApiError } from '../../api/authApi.js';
import { HOME_ROUTE_BY_ROLE, useAuth } from '../../context/AuthContext.jsx';
import { RmsAuthLayout } from '../../components/RmsAuthLayout.jsx';

export function UnifiedLoginPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [schoolInfoOpen, setSchoolInfoOpen] = useState(false);

  if (!authLoading && user) {
    return <Navigate to={HOME_ROUTE_BY_ROLE[user.role] || '/'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const signedInUser = await login(identifier.trim(), password);
      const destination = HOME_ROUTE_BY_ROLE[signedInUser?.role] || '/';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Invalid User ID or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RmsAuthLayout>
      <div className="mx-auto max-w-md space-y-4 pt-1">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#85662D]">
            Unified ERP Sign In
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Enter your institution-issued User ID &amp; password to access your portal
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* User ID Field */}
          <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 transition focus-within:border-[#C5A059] focus-within:ring-2 focus-within:ring-[#C5A059]/20">
            <span className="mr-3 border-r border-[#E5E9F2] pr-3 text-[#C5A059]">
              <User className="h-4 w-4" />
            </span>
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="User ID (e.g. STU-1001, TCH-1001, or Email)"
              aria-label="User ID"
              className="w-full bg-transparent text-sm text-[#0B2545] placeholder-[#64748B] focus:outline-none"
            />
          </div>

          {/* Password Field */}
          <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 transition focus-within:border-[#C5A059] focus-within:ring-2 focus-within:ring-[#C5A059]/20">
            <span className="mr-3 border-r border-[#E5E9F2] pr-3 text-[#C5A059]">
              <Lock className="h-4 w-4" />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              className="w-full bg-transparent text-sm text-[#0B2545] placeholder-[#64748B] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="ml-2 text-[#64748B] hover:text-[#0B2545]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Gold Gradient Sign In CTA */}
          <button
            type="submit"
            disabled={submitting || authLoading}
            style={{
              background: 'linear-gradient(90deg, #C5A059 0%, #DEBF81 100%)',
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-[#0B2545] shadow-lg shadow-[#C5A059]/25 transition hover:brightness-105 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* 2 Side-by-Side Outlined Secondary Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => setForgotOpen(true)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition hover:border-[#C5A059] hover:text-[#0B2545]"
          >
            Forgot Password ?
          </button>

          <button
            type="button"
            onClick={() => setSchoolInfoOpen(true)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition hover:border-[#C5A059] hover:text-[#0B2545]"
          >
            School Info
          </button>
        </div>
      </div>

      {/* Forgot Password Administration Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B33]/60 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#E5E9F2] bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-[#E5E9F2] pb-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#C5A059]" />
                <h2 className="text-sm font-bold text-[#0B2545]">Password Assistance</h2>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#FAF6EC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[#334155]">
              Password resets are handled by RMS World School Administration. Please contact the
              ERP Helpdesk with your User ID to get a new password issued.
            </p>

            <div className="mt-3.5 space-y-2 text-xs">
              <a
                href="tel:+919728035202"
                className="flex items-center gap-2.5 rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/70 px-3 py-2.5 hover:border-[#C5A059]"
              >
                <Phone className="h-4 w-4 text-[#C5A059]" />
                <span className="font-semibold text-[#0B2545]">+91 9728035202</span>
              </a>
              <a
                href="mailto:admissions@rmsworldschool.edu.in"
                className="flex items-center gap-2.5 rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/70 px-3 py-2.5 hover:border-[#C5A059]"
              >
                <Mail className="h-4 w-4 text-[#C5A059]" />
                <span className="font-semibold text-[#0B2545]">
                  admissions@rmsworldschool.edu.in
                </span>
              </a>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="rounded-xl bg-[#0B2545] px-4 py-2 text-xs font-medium text-white hover:bg-[#123663]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* School Info Modal */}
      {schoolInfoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B33]/60 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#E5E9F2] bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-[#E5E9F2] pb-2.5">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#C5A059]" />
                <div>
                  <h2 className="text-sm font-bold text-[#0B2545]">RMS Group of Institutions</h2>
                  <p className="text-[11px] text-[#64748B]">CBSE Affiliated • Aff. No. 530672</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSchoolInfoOpen(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#FAF6EC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-[#334155]">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/70 px-3 py-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A059]" />
                <div>
                  <p className="font-semibold text-[#0B2545]">Campuses</p>
                  <p className="text-[11px] text-[#64748B]">
                    Rewari (Sec. 4) • Sulkha • Dharuhera
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/70 px-3 py-2.5">
                <p className="font-semibold text-[#0B2545]">Admissions Open 2027–28</p>
                <p className="text-[11px] text-[#64748B]">
                  Nursery to Class XII • School + Coaching in a Single Fee
                </p>
              </div>

              <a
                href="tel:+919728035202"
                className="flex items-center gap-2.5 rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/70 px-3 py-2.5 hover:border-[#C5A059]"
              >
                <Phone className="h-4 w-4 text-[#C5A059]" />
                <span className="font-semibold text-[#0B2545]">+91 9728035202</span>
              </a>

              <a
                href="mailto:admissions@rmsworldschool.edu.in"
                className="flex items-center gap-2.5 rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/70 px-3 py-2.5 hover:border-[#C5A059]"
              >
                <Mail className="h-4 w-4 text-[#C5A059]" />
                <span className="font-semibold text-[#0B2545]">
                  admissions@rmsworldschool.edu.in
                </span>
              </a>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setSchoolInfoOpen(false)}
                className="rounded-xl bg-[#0B2545] px-4 py-2 text-xs font-medium text-white hover:bg-[#123663]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </RmsAuthLayout>
  );
}
