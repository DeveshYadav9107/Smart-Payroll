import { useEffect, useRef, useState } from 'react';

export function DashboardBlock({
  title,
  icon: Icon,
  badge = null,
  heightClass = 'h-[360px]',
  headerRight = null,
  footer = null,
  children,
}) {
  const bodyRef = useRef(null);
  const [hasVerticalOverflow, setHasVerticalOverflow] = useState(false);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return undefined;

    const checkOverflow = () => {
      setHasVerticalOverflow(el.scrollHeight > el.clientHeight + 2);
    };

    checkOverflow();

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(checkOverflow);
      ro.observe(el);
    }
    return () => {
      ro?.disconnect();
    };
  }, [children]);

  return (
    <div
      className={`prestige-card flex flex-col rounded-xl transition-[box-shadow,border-color] duration-150 hover:border-[#D4D8E0] hover:shadow-[0_4px_12px_rgba(10,34,64,0.06)] ${heightClass}`}
    >
      {/* Integrated Clean Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#F1F3F6] px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          {Icon && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] text-[#0A2240]">
              <Icon className="h-4 w-4 text-[#0A2240]" weight="duotone" />
            </span>
          )}
          <h3 className="font-heading truncate text-sm font-semibold text-[#0A2240]">{title}</h3>
          {badge !== null && badge !== undefined && (
            <span className="font-tabular shrink-0 rounded-full border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-0.5 text-[11px] font-semibold text-[#8C6A22]">
              {badge}
            </span>
          )}
        </div>

        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>

      {/* Internally Scrollable Body (only intercepts Lenis wheel when vertical overflow exists & not past boundary) */}
      <div
        ref={bodyRef}
        data-lenis-prevent={hasVerticalOverflow ? '' : undefined}
        onWheel={(e) => {
          const el = e.currentTarget;
          if (el.scrollHeight <= el.clientHeight + 2) return;
          const atTop = el.scrollTop <= 0 && e.deltaY < 0;
          const atBottom =
            el.scrollTop + el.clientHeight >= el.scrollHeight - 2 && e.deltaY > 0;
          if (!atTop && !atBottom) {
            e.stopPropagation();
          }
        }}
        className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3.5 sm:px-5"
      >
        {children}
      </div>

      {/* Optional Pinned Footer */}
      {footer && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-xl border-t border-[#F1F3F6] bg-[#FAF9F6] px-4 py-2.5 text-xs sm:px-5">
          {footer}
        </div>
      )}
    </div>
  );
}
