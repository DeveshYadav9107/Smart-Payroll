import { useState } from 'react';
import { CheckCircle, Eye, EyeSlash, Key, ShieldCheck } from '@phosphor-icons/react';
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
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">Change Password</h1>
        <p className="text-xs text-[#64748B]">
          Update password for account{' '}
          <span className="font-tabular font-semibold text-[#0A2240]">
            {user?.userId || user?.email}
          </span>
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="prestige-card space-y-4 rounded-xl p-5"
      >
        <div className="flex items-center gap-2.5 border-b border-[#F1F3F6] pb-3.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
            <Key className="h-4 w-4" weight="duotone" />
          </span>
          <div>
            <h2 className="font-heading text-sm font-semibold text-[#0A2240]">Security Credentials</h2>
            <p className="text-[11px] text-[#64748B]">
              All other active devices will be signed out automatically
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2.5 text-xs text-[#047857]">
            <CheckCircle className="h-4 w-4 shrink-0" weight="fill" />
            <span>{success}</span>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#0A2240]">Old Password *</label>
          <div className="relative">
            <input
              type={show.old ? 'text' : 'password'}
              required
              value={form.oldPassword}
              onChange={(e) => setForm((p) => ({ ...p, oldPassword: e.target.value }))}
              className="w-full rounded-xl border border-[#E6E8EC] py-2.5 pr-10 pl-3 text-sm focus:border-[#C89B3C] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShow((p) => ({ ...p, old: !p.old }))}
              className="absolute top-2.5 right-3 text-[#64748B] transition-colors hover:text-[#0A2240]"
            >
              {show.old ? <EyeSlash className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#0A2240]">New Password *</label>
          <div className="relative">
            <input
              type={show.new ? 'text' : 'password'}
              required
              value={form.newPassword}
              onChange={(e) => setForm((p) => ({ ...p, newPassword: e.target.value }))}
              className="w-full rounded-xl border border-[#E6E8EC] py-2.5 pr-10 pl-3 text-sm focus:border-[#C89B3C] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShow((p) => ({ ...p, new: !p.new }))}
              className="absolute top-2.5 right-3 text-[#64748B] transition-colors hover:text-[#0A2240]"
            >
              {show.new ? <EyeSlash className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
            Confirm New Password *
          </label>
          <div className="relative">
            <input
              type={show.confirm ? 'text' : 'password'}
              required
              value={form.confirmPassword}
              onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              className="w-full rounded-xl border border-[#E6E8EC] py-2.5 pr-10 pl-3 text-sm focus:border-[#C89B3C] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShow((p) => ({ ...p, confirm: !p.confirm }))}
              className="absolute top-2.5 right-3 text-[#64748B] transition-colors hover:text-[#0A2240]"
            >
              {show.confirm ? <EyeSlash className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#0A2240]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#8C6A22]" weight="duotone" />
            Password Requirements
          </div>
          <ul className="grid gap-1 text-[11px] sm:grid-cols-2">
            {rules.map((r) => (
              <li
                key={r.label}
                className={r.ok ? 'font-medium text-[#047857]' : 'text-[#64748B]'}
              >
                {r.ok ? '✓' : '•'} {r.label}
              </li>
            ))}
          </ul>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-[#0A2240] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-50"
        >
          {saving ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>
    </section>
  );
}
