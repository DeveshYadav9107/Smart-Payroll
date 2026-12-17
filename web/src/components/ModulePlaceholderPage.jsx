export function ModulePlaceholderPage({ title, description, phase = 'Upcoming Phase' }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
          <p className="mt-0.5 text-xs text-slate-500">{description}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {phase}
        </span>
      </div>

      <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
        <p className="text-sm font-medium text-slate-700">{title} workspace is ready</p>
        <p className="mt-1 text-xs text-slate-500">
          Navigation and RBAC protection are active. Full CRUD and workflows will be wired here next.
        </p>
      </div>
    </section>
  );
}
