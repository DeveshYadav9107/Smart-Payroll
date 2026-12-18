export function StatusBadge({ label, tone = 'neutral' }) {
  const styles = {
    navy: 'bg-[#0A2240]/10 text-[#0A2240] border-[#0A2240]/20',
    gold: 'bg-[#FBF6EA] text-[#8C6A22] border-[#E6D5A9]',
    info: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
    success: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    neutral: 'bg-slate-100 text-[#334155] border-[#E6E8EC]',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${styles[tone] || styles.neutral}`}
    >
      {label}
    </span>
  );
}
