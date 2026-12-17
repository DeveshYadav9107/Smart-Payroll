import { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, ShieldAlert } from 'lucide-react';
import { ModalShell } from './ModalShell.jsx';

export function CredentialsIssuedModal({
  isOpen,
  onClose,
  title = 'Login Credentials Ready',
  name,
  subtitle,
  userId,
  email,
  password,
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [isOpen, userId, password]);

  const handleCopy = async () => {
    const lines = [
      'RMS World School ERP — Login Credentials',
      `Name: ${name || ''}`,
      ...(subtitle ? [`Details: ${subtitle}`] : []),
      `User ID: ${userId || ''}`,
      ...(email ? [`Email: ${email}`] : []),
      `Password: ${password || ''}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (_err) {
      setCopied(false);
    }
  };

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-[#C5A059]/50 bg-[#FAF6EC] p-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B2545] text-[#E3C68A]">
            <KeyRound className="h-4 w-4" />
          </div>
          <div className="min-w-0 text-xs">
            <p className="font-bold text-[#0B2545]">{name}</p>
            {subtitle && <p className="text-slate-600">{subtitle}</p>}
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[#E5E9F2] bg-white p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Issued User ID</span>
            <span className="font-mono text-sm font-bold text-[#0B2545]">{userId || '—'}</span>
          </div>
          {email && (
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
              <span className="text-slate-500">Registered Email</span>
              <span className="font-medium text-slate-700">{email}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
            <span className="text-slate-500">Issued Password</span>
            <span className="rounded border border-[#C5A059]/40 bg-[#FAF6EC] px-2.5 py-0.5 font-mono text-sm font-bold text-[#0B2545]">
              {password || '—'}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
          <span>
            This password is displayed once only. It is encrypted in the database and cannot be
            viewed again. Please copy and share securely with the user.
          </span>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#FAF6EC] px-4 py-2 text-xs font-semibold text-[#0B2545] hover:bg-[#F2E6CA]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy Credentials'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663]"
          >
            Done
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
