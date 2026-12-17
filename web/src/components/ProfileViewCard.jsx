import { useAuth } from '../context/AuthContext.jsx';

export function ProfileViewCard({ title }) {
  const { user, refreshProfile } = useAuth();

  if (!user) return null;

  const fields = [
    { label: 'Full Name', value: user.name },
    { label: 'Role', value: user.role },
    { label: 'Email', value: user.email },
    { label: 'Phone', value: user.phone || 'Not provided' },
    ...(user.staffId ? [{ label: 'Staff ID', value: user.staffId }] : []),
    ...(user.employeeRole ? [{ label: 'Staff Type', value: user.employeeRole }] : []),
    ...(user.designation ? [{ label: 'Designation', value: user.designation }] : []),
    ...(user.department?.name
      ? [{ label: 'Department', value: `${user.department.name} (${user.department.code})` }]
      : []),
    ...(user.rollNumber ? [{ label: 'Roll Number', value: user.rollNumber }] : []),
    ...(user.studentCode ? [{ label: 'Student Code', value: user.studentCode }] : []),
    ...(user.className
      ? [{ label: 'Class & Section', value: `${user.className} - ${user.section}` }]
      : []),
    ...(user.academicYear ? [{ label: 'Academic Year', value: user.academicYear }] : []),
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
          <p className="text-xs text-slate-500">Live profile loaded from PostgreSQL</p>
        </div>
        <button
          type="button"
          onClick={refreshProfile}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Refresh Profile
        </button>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((item) => (
          <div key={item.label} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <dt className="text-[11px] font-medium text-slate-500">{item.label}</dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
