export function StatusBadge({ label, tone = 'neutral' }) {
  const styles = {
    navy: 'bg-[#0B2545]/10 text-[#0B2545] border-[#0B2545]/20',
    gold: 'bg-[#FAF6EC] text-[#85662D] border-[#C5A059]/40',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-[#FAF6EC] text-[#85662D] border-[#C5A059]/40',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    neutral: 'bg-slate-100 text-[#334155] border-[#E5E9F2]',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[tone] || styles.neutral}`}
    >
      {label}
    </span>
  );
}
