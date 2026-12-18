export function DashboardBlock({
  title,
  icon: Icon,
  badge = null,
  heightClass = 'h-[370px]',
  headerRight = null,
  footer = null,
  children,
}) {
  return (
    <div
      className={`relative mt-4 flex flex-col rounded-2xl border border-[#C5A059]/45 bg-white shadow-sm transition-shadow hover:shadow-md ${heightClass}`}
    >
      {/* Floating Gold Pill Header */}
      <div className="absolute -top-4 left-4 right-4 z-10 flex items-center justify-between gap-2 pointer-events-none">
        <div
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide text-[#0B2545] shadow-sm"
          style={{
            background: 'linear-gradient(90deg, #C5A059 0%, #DEBF81 100%)',
          }}
        >
          {Icon && <Icon className="h-3.5 w-3.5 shrink-0 text-[#0B2545]" />}
          <span>{title}</span>
          {badge !== null && badge !== undefined && (
            <span className="rounded-full bg-[#0B2545] px-2 py-0.5 text-[10px] font-bold text-[#E3C68A]">
              {badge}
            </span>
          )}
        </div>

        {headerRight && <div className="pointer-events-auto">{headerRight}</div>}
      </div>

      {/* Internally Scrollable Body */}
      <div className="custom-scrollbar flex-1 overflow-y-auto px-4 pt-7 pb-3">{children}</div>

      {/* Optional Pinned Footer */}
      {footer && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t border-slate-100 bg-[#FAF6EC]/70 px-4 py-2.5 text-xs">
          {footer}
        </div>
      )}
    </div>
  );
}
