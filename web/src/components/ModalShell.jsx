import { X } from 'lucide-react';

export function ModalShell({ isOpen, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B33]/60 backdrop-blur-[1px] p-4">
      <div
        className={`flex max-h-[90vh] w-full ${maxWidth} flex-col rounded-xl border border-[#E5E9F2] bg-white shadow-xl`}
      >
        <div className="flex items-center justify-between border-b border-[#E5E9F2] bg-[#FAF6EC]/70 px-5 py-3.5 rounded-t-xl">
          <div>
            <h2 className="text-sm font-semibold text-[#0B2545]">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-[#F2E6CA]/60 hover:text-[#0B2545]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
