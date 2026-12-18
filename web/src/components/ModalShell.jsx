import { useEffect } from 'react';
import { X } from '@phosphor-icons/react';

export function ModalShell({
  isOpen,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081A33]/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative flex max-h-[90vh] w-full ${maxWidth} flex-col rounded-2xl border border-[#E6E8EC] bg-white shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E6E8EC] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-heading truncate text-base font-semibold text-[#0A2240]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-transparent p-1.5 text-[#64748B] transition-colors hover:border-[#E6E8EC] hover:bg-[#FAF9F6] hover:text-[#0A2240]"
          >
            <X className="h-4 w-4" weight="bold" />
          </button>
        </div>

        <div data-lenis-prevent className="custom-scrollbar flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>
      </div>
    </div>
  );
}
