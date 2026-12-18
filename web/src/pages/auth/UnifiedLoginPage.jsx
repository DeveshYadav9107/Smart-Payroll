import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Buildings,
  Eye,
  EyeSlash,
  Lock,
  Envelope,
  MapPin,
  Phone,
  ShieldCheck,
  SpinnerGap,
  User,
  X,
} from '@phosphor-icons/react';
import { extractApiError } from '../../api/authApi.js';
import { HOME_ROUTE_BY_ROLE, useAuth } from '../../context/AuthContext.jsx';

export function UnifiedLoginPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [heroError, setHeroError] = useState(false);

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
    <div className="flex min-h-screen w-full bg-[#F7F8FB]">
      {/* Left Half: Campus Hero Showcase (Desktop lg and above) */}
      <aside className="relative hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-1/2 overflow-hidden bg-[#0B2545]">
        {!heroError ? (
          <>
            <img
              src="/rms-hero.jpg"
              alt="RMS World School Campus"
              onError={() => setHeroError(true)}
              className="h-full w-full object-cover object-top"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
              style={{
                background:
                  'linear-gradient(180deg, rgba(11, 37, 69, 0) 0%, rgba(8, 27, 51, 0.55) 100%)',
              }}
            />
          </>
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center p-10 text-center text-white"
            style={{
              background:
                'radial-gradient(circle at top, #123663 0%, #0B2545 55%, #081B33 100%)',
            }}
          >
            <img
              src="/rms-logo.png"
              alt="RMS World School Crest"
              className="h-36 w-auto drop-shadow-xl"
            />
            <h2 className="mt-6 font-serif text-3xl font-extrabold tracking-wide text-[#DEBF81]">
              RMS WORLD SCHOOL
            </h2>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">
              RMS Group of Institutions • CBSE Affiliated (530672)
            </p>
            <p className="mt-4 max-w-md text-sm italic text-slate-200">
              &ldquo;We Prepare Students For Life, Not Just For Tests.&rdquo;
            </p>
          </div>
        )}
      </aside>

      {/* Right Half: Full Right-Half Edge-to-Edge on Desktop; Clean Mobile Card on < lg */}
      <section className="flex min-h-screen w-full items-center justify-center bg-[#F7F8FB] sm:px-6 sm:py-8 lg:w-1/2 lg:items-stretch lg:justify-stretch lg:bg-white lg:p-0">
        <div className="flex min-h-screen w-full max-w-[460px] flex-col justify-between overflow-hidden bg-white sm:min-h-[720px] sm:rounded-3xl sm:border sm:border-[#E5E9F2] sm:shadow-xl lg:min-h-screen lg:max-w-none lg:rounded-none lg:border-0 lg:shadow-none">
          {/* Top Band: Satin Gold Fade -> Pure White */}
          <header
            className="px-6 pt-6 pb-4 text-center lg:pt-8"
            style={{
              background:
                'linear-gradient(180deg, #D9BA7C 0%, #EFE0BE 48%, #FFFFFF 100%)',
            }}
          >
            <div className="mx-auto flex max-w-md flex-col items-center">
              <img
                src="/rms-logo.png"
                alt="RMS World School Crest"
                className="h-24 w-auto drop-shadow-md sm:h-28"
              />
              <div className="mt-2.5 w-full border-t border-b border-[#C5A059]/75 py-1.5">
                <h1 className="font-serif text-xl font-extrabold tracking-wide text-[#0B2545] sm:text-2xl">
                  RMS WORLD SCHOOL
                </h1>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0B2545]/85">
                  RMS Group of Institutions
                </p>
              </div>
              <p className="mt-2 text-xs italic text-[#334155]">
                &ldquo;We Prepare Students For Life, Not Just For Tests.&rdquo;
              </p>
            </div>
          </header>

          {/* Middle Band: Pure White Unified Login Form */}
          <main className="flex flex-1 items-center justify-center bg-white px-6 py-4 sm:px-8 lg:px-12">
            <div className="mx-auto w-full max-w-md space-y-4">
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
                {/* User ID Input */}
                <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 transition-colors focus-within:border-[#C89B3C] focus-within:ring-2 focus-within:ring-[#C89B3C]/20">
                  <span className="mr-3 border-r border-[#E6E8EC] pr-3 text-[#C89B3C]">
                    <User className="h-4 w-4" weight="duotone" />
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

                {/* Password Input */}
                <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 transition-colors focus-within:border-[#C89B3C] focus-within:ring-2 focus-within:ring-[#C89B3C]/20">
                  <span className="mr-3 border-r border-[#E6E8EC] pr-3 text-[#C89B3C]">
                    <Lock className="h-4 w-4" weight="duotone" />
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
                    {showPassword ? <EyeSlash className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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
                      <SpinnerGap className="h-4 w-4 animate-spin" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="h-4 w-4" weight="bold" />
                    </>
                  )}
                </button>
              </form>

              {/* Secondary Assistance Buttons */}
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
          </main>

          {/* Bottom Band: Pure White -> Soft Gold Institutional Banner */}
          <footer
            className="px-5 pt-4 pb-6 text-center"
            style={{
              background:
                'linear-gradient(180deg, #FFFFFF 0%, #F2E4C5 52%, #D9BA7C 100%)',
            }}
          >
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B2545]">
              RMS GROUP OF INSTITUTIONS
            </p>

            <div className="mt-1.5 flex items-center justify-center gap-2">
              <span className="text-lg font-black tracking-tight text-[#0B2545] sm:text-xl">
                CBSE AFFILIATED
              </span>
              <span className="rounded-md border border-[#85662D]/50 bg-[#FFFFFF]/85 px-2 py-0.5 text-[11px] font-extrabold text-[#85662D] shadow-2xs">
                AFF. NO. 530672
              </span>
            </div>

            <div className="mx-auto mt-2 inline-block rounded-lg bg-[#0B2545] px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-[#E3C68A] shadow-xs">
              SCHOOL + COACHING IN A SINGLE FEE
            </div>

            <div className="mx-auto mt-2.5 max-w-md rounded-lg border border-[#85662D]/60 bg-white/50 px-3 py-1.5 text-[10px] font-semibold text-[#0B2545]">
              Rewari (Sec. 4) • Sulkha • Dharuhera | Admissions Open 2027-28 (Nursery to XII)
            </div>
          </footer>
        </div>
      </section>

      {/* Forgot Password Administration Modal */}
      {forgotOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081A33]/60 px-4"
        >
          <div
            data-lenis-prevent
            className="custom-scrollbar max-h-[85vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#E5E9F2] pb-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
                <h2 className="font-heading text-sm font-bold text-[#0A2240]">Password Assistance</h2>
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
                className="flex items-center gap-2.5 rounded-xl border border-[#E6E8EC] bg-[#FBF6EA]/70 px-3 py-2.5 transition-colors hover:border-[#C89B3C]"
              >
                <Phone className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
                <span className="font-tabular font-semibold text-[#0A2240]">+91 9728035202</span>
              </a>
              <a
                href="mailto:admissions@rmsworldschool.edu.in"
                className="flex items-center gap-2.5 rounded-xl border border-[#E6E8EC] bg-[#FBF6EA]/70 px-3 py-2.5 transition-colors hover:border-[#C89B3C]"
              >
                <Envelope className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
                <span className="font-semibold text-[#0A2240]">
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
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081A33]/60 px-4"
        >
          <div
            data-lenis-prevent
            className="custom-scrollbar max-h-[85vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#E5E9F2] pb-2.5">
              <div className="flex items-center gap-2">
                <Buildings className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
                <div>
                  <h2 className="font-heading text-sm font-bold text-[#0A2240]">RMS Group of Institutions</h2>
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
    </div>
  );
}
