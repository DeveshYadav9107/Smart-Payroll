import { useEffect, useState } from 'react';
import { Check, Copy, Key, ShieldWarning } from '@phosphor-icons/react';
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
        <div className="flex items-start gap-3 rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] p-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0A2240] text-[#E8CA7A]">
            <Key className="h-4 w-4" weight="duotone" />
          </div>
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-[#0A2240]">{name}</p>
            {subtitle && <p className="text-[#64748B]">{subtitle}</p>}
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[#E6E8EC] bg-white p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#64748B]">Issued User ID</span>
            <span className="font-tabular text-sm font-semibold text-[#0A2240]">{userId || '—'}</span>
          </div>
          {email && (
            <div className="flex items-center justify-between gap-2 border-t border-[#F1F3F6] pt-2">
              <span className="text-[#64748B]">Registered Email</span>
              <span className="font-medium text-[#334155]">{email}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 border-t border-[#F1F3F6] pt-2">
            <span className="text-[#64748B]">Issued Password</span>
            <span className="font-tabular rounded border border-[#E6D5A9] bg-[#FBF6EA] px-2.5 py-0.5 text-sm font-semibold text-[#0A2240]">
              {password || '—'}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[11px] text-[#B45309]">
          <ShieldWarning className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]" weight="fill" />
          <span>
            This password is displayed once only. It is encrypted in the database and cannot be
            viewed again. Please copy and share securely with the user.
          </span>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#F1F3F6] pt-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C89B3C] bg-[#FBF6EA] px-4 py-2 text-xs font-semibold text-[#0A2240] transition-colors hover:bg-[#F3E5C2]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#047857]" weight="bold" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy Credentials'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
          >
            Done
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
