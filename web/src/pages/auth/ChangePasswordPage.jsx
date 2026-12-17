import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { authApi, extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function ChangePasswordPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [show, setShow] = useState({
    old: false,
    new: false,
    confirm: false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const pw = form.newPassword;
  const rules = [
    { label: 'At least 8 characters', ok: pw.length >= 8 },
    { label: 'One uppercase letter (A-Z)', ok: /[A-Z]/.test(pw) },
    { label: 'One lowercase letter (a-z)', ok: /[a-z]/.test(pw) },
    { label: 'One number (0-9)', ok: /\d/.test(pw) },
    { label: 'One special character (@, #, !, ...)', ok: /[^A-Za-z0-9]/.test(pw) },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await authApi.changePassword(form);
      setSuccess(
        res.message || 'Password updated successfully. Other active sessions were signed out.'
      );
      setForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(extractApiError(err, 'Unable to change password.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">Change Password</h1>
        <p className="text-xs text-slate-500">
          Update password for account <span className="font-mono font-semibold text-[#0B2545]">{user?.userId || user?.email}</span>
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#E5E9F2] bg-white p-5 shadow-xs"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FAF6EC] text-[#85662D]">
            <KeyRound className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[#0B2545]">Security Credentials</h2>
            <p className="text-[11px] text-slate-500">
              All other active devices will be signed out automatically
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Old Password *</label>
          <div className="relative">
            <input
              type={show.old ? 'text' : 'password'}
              required
              value={form.oldPassword}
              onChange={(e) => setForm((p) => ({ ...p, oldPassword: e.target.value }))}
              className="w-full rounded-xl border border-[#E5E9F2] py-2.5 pr-10 pl-3 text-sm focus:border-[#C5A059] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShow((p) => ({ ...p, old: !p.old }))}
              className="absolute top-2.5 right-3 text-slate-400 hover:text-[#0B2545]"
            >
              {show.old ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#0B2545]">New Password *</label>
          <div className="relative">
            <input
              type={show.new ? 'text' : 'password'}
              required
              value={form.newPassword}
              onChange={(e) => setForm((p) => ({ ...p, newPassword: e.target.value }))}
              className="w-full rounded-xl border border-[#E5E9F2] py-2.5 pr-10 pl-3 text-sm focus:border-[#C5A059] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShow((p) => ({ ...p, new: !p.new }))}
              className="absolute top-2.5 right-3 text-slate-400 hover:text-[#0B2545]"
            >
              {show.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
            Confirm New Password *
          </label>
          <div className="relative">
            <input
              type={show.confirm ? 'text' : 'password'}
              required
              value={form.confirmPassword}
              onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              className="w-full rounded-xl border border-[#E5E9F2] py-2.5 pr-10 pl-3 text-sm focus:border-[#C5A059] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShow((p) => ({ ...p, confirm: !p.confirm }))}
              className="absolute top-2.5 right-3 text-slate-400 hover:text-[#0B2545]"
            >
              {show.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/60 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#0B2545]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#85662D]" />
            Password Requirements
          </div>
          <ul className="grid gap-1 text-[11px] sm:grid-cols-2">
            {rules.map((r) => (
              <li
                key={r.label}
                className={r.ok ? 'font-medium text-emerald-700' : 'text-slate-500'}
              >
                {r.ok ? '✓' : '•'} {r.label}
              </li>
            ))}
          </ul>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-[#0B2545] py-2.5 text-xs font-semibold text-white transition hover:bg-[#123663] disabled:opacity-50"
        >
          {saving ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>
    </section>
  );
}
