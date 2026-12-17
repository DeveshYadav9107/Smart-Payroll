import { useEffect, useState } from 'react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';

function formatMoney(v) {
  return Number(v || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function toInputDate(v) {
  if (!v) return '';
  return new Date(v).toISOString().slice(0, 10);
}

export function StaffProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    phone: '',
    address: '',
    emergencyContact: '',
    gender: '',
    dateOfBirth: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    staffApi
      .getProfile()
      .then((res) => {
        if (!active) return;
        const p = res.data?.profile;
        setProfile(p);
        if (p) {
          setForm({
            phone: p.phone || '',
            address: p.address || '',
            emergencyContact: p.emergencyContact || '',
            gender: p.gender || '',
            dateOfBirth: toInputDate(p.dateOfBirth),
          });
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to fetch profile.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await staffApi.updateProfile({
        ...form,
        dateOfBirth: form.dateOfBirth || null,
      });
      setProfile(res.data?.profile || profile);
      setSuccess(res.message || 'Personal information updated.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-xs text-slate-500">
        Loading profile...
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">Personal Information</h1>
        <p className="text-xs text-slate-500">
          Update your contact details and review your employment & salary structure
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Editable Personal Info */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs"
        >
          <h2 className="border-b border-slate-100 pb-2 text-sm font-semibold text-[#0B2545]">
            Editable Contact Details
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Emergency Contact
              </label>
              <input
                type="text"
                value={form.emergencyContact}
                onChange={(e) =>
                  setForm((p) => ({ ...p, emergencyContact: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Date of Birth
              </label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Personal Info'}
            </button>
          </div>
        </form>

        {/* Read-only Job, Bank & Salary Summary */}
        <div className="space-y-4 rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
          <h2 className="border-b border-slate-100 pb-2 text-sm font-semibold text-[#0B2545]">
            Job, Bank &amp; Salary Structure (Read-Only)
          </h2>

          <dl className="grid gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
              <dt className="text-slate-500">Full Name</dt>
              <dd className="mt-0.5 font-semibold text-[#0B2545]">
                {profile?.firstName} {profile?.lastName}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
              <dt className="text-slate-500">Staff ID</dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#0B2545]">
                {profile?.staffId}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
              <dt className="text-slate-500">Department</dt>
              <dd className="mt-0.5 font-medium text-[#0B2545]">
                {profile?.department?.name || '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
              <dt className="text-slate-500">Role / Designation</dt>
              <dd className="mt-0.5 font-medium text-[#0B2545]">
                {profile?.employeeRole} {profile?.designation ? `(${profile.designation})` : ''}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
              <dt className="text-slate-500">Bank &amp; Account</dt>
              <dd className="mt-0.5 font-medium text-[#0B2545]">
                {profile?.bankName || '—'} {profile?.bankAccountNo ? `• ${profile.bankAccountNo}` : ''}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
              <dt className="text-slate-500">IFSC / PAN</dt>
              <dd className="mt-0.5 font-mono font-medium text-[#0B2545]">
                {[profile?.ifscCode, profile?.panNumber].filter(Boolean).join(' / ') || '—'}
              </dd>
            </div>
          </dl>

          <div className="rounded-lg border border-[#E5E9F2] p-3 text-xs">
            <p className="mb-2 font-semibold text-[#0B2545]">Monthly Salary Breakdown</p>
            <div className="grid grid-cols-2 gap-y-1">
              <span className="text-slate-500">Base Salary</span>
              <span className="text-right font-medium">{formatMoney(profile?.baseSalary)}</span>
              <span className="text-slate-500">HRA</span>
              <span className="text-right font-medium">{formatMoney(profile?.hra)}</span>
              <span className="text-slate-500">Allowances</span>
              <span className="text-right font-medium">{formatMoney(profile?.allowances)}</span>
              <span className="text-slate-500">PF / Tax Deductions</span>
              <span className="text-right font-medium text-rose-700">
                -{formatMoney((profile?.pfDeduction || 0) + (profile?.taxDeduction || 0))}
              </span>
              <span className="border-t border-slate-100 pt-1 font-semibold text-[#0B2545]">
                Estimated Net
              </span>
              <span className="border-t border-slate-100 pt-1 text-right font-bold text-[#0B2545]">
                {formatMoney(profile?.netSalary)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
