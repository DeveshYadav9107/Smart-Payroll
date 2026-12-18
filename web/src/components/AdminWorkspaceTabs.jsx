export function AdminWorkspaceTabs({
  title,
  subtitle,
  tabs = [],
  activeTab,
  onTabChange,
  rightAction = null,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-bold text-[#0A2240]">{title}</h1>
          {subtitle && <p className="text-xs text-[#64748B]">{subtitle}</p>}
        </div>
        {rightAction && <div className="flex shrink-0 items-center gap-2">{rightAction}</div>}
      </div>

      <div className="prestige-card flex flex-wrap gap-1.5 rounded-xl p-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#0A2240] text-[#E8CA7A]'
                  : 'text-[#334155] hover:bg-[#FBF6EA] hover:text-[#0A2240]'
              }`}
            >
              {Icon && (
                <Icon className="h-3.5 w-3.5 shrink-0" weight={active ? 'duotone' : 'regular'} />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
