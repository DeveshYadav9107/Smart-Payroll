import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera } from '@phosphor-icons/react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';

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
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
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
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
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

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSuccess('');
    setUploadingPhoto(true);
    try {
      const res = await staffApi.uploadPhoto(file);
      if (res.data?.profile) {
        setProfile(res.data.profile);
      }
      await refreshProfile();
      setSuccess(res.message || 'Profile photo updated.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload profile photo.'));
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Personal Information</h1>
          <p className="text-xs text-[#64748B]">
            Update your contact details and review your employment &amp; salary structure
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/staff')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </button>
      </div>

      {/* Circular Photo Banner */}
      <div className="prestige-card flex flex-wrap items-center gap-4 rounded-xl p-4">
        {profile?.photoUrl ? (
          <img
            src={profile.photoUrl}
            alt={`${profile.firstName} ${profile.lastName}`}
            className="h-16 w-16 rounded-full border-2 border-[#C89B3C] object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#C89B3C] bg-[#0A2240] text-base font-bold text-[#E8CA7A]">
            {(profile?.firstName || 'S').charAt(0).toUpperCase()}
            {(profile?.lastName || '').charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h2 className="font-heading text-sm font-bold text-[#0A2240]">
            {profile?.firstName} {profile?.lastName}
          </h2>
          <p className="text-xs text-[#64748B]">
            {profile?.designation || profile?.employeeRole} • {profile?.department?.name || 'Staff'} •{' '}
            <span className="font-tabular">{profile?.staffId}</span>
          </p>
          <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-3 py-1 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]">
            <Camera className="h-3.5 w-3.5 text-[#8C6A22]" weight="duotone" />
            <span>{uploadingPhoto ? 'Uploading...' : 'Change Photo (max 3 MB)'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploadingPhoto}
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>
        </div>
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
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Personal Info'}
            </button>
          </div>
        </form>

        {/* Read-only Job, Bank & Salary Summary */}
        <div className="prestige-card space-y-4 rounded-xl p-5">
          <h2 className="font-heading border-b border-[#F1F3F6] pb-2 text-sm font-semibold text-[#0A2240]">
            Job, Bank &amp; Salary Structure (Read-Only)
          </h2>

          <dl className="grid gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-3">
              <dt className="text-[#64748B]">Full Name</dt>
              <dd className="mt-0.5 font-semibold text-[#0A2240]">
                {profile?.firstName} {profile?.lastName}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-3">
              <dt className="text-[#64748B]">Staff ID</dt>
              <dd className="font-tabular mt-0.5 font-semibold text-[#0A2240]">
                {profile?.staffId}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-3">
              <dt className="text-[#64748B]">Department</dt>
              <dd className="mt-0.5 font-medium text-[#0A2240]">
                {profile?.department?.name || '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-3">
              <dt className="text-[#64748B]">Role / Designation</dt>
              <dd className="mt-0.5 font-medium text-[#0A2240]">
                {profile?.employeeRole} {profile?.designation ? `(${profile.designation})` : ''}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-3">
              <dt className="text-[#64748B]">Bank &amp; Account</dt>
              <dd className="font-tabular mt-0.5 font-medium text-[#0A2240]">
                {profile?.bankName || '—'} {profile?.bankAccountNo ? `• ${profile.bankAccountNo}` : ''}
              </dd>
            </div>
            <div className="rounded-lg border border-[#E6E8EC] bg-[#FAF9F6] p-3">
              <dt className="text-[#64748B]">IFSC / PAN</dt>
              <dd className="font-tabular mt-0.5 font-medium text-[#0A2240]">
                {[profile?.ifscCode, profile?.panNumber].filter(Boolean).join(' / ') || '—'}
              </dd>
            </div>
          </dl>

          <div className="rounded-lg border border-[#E6E8EC] p-3 text-xs">
            <p className="font-heading mb-2 font-semibold text-[#0A2240]">Monthly Salary Breakdown</p>
            <div className="grid grid-cols-2 gap-y-1">
              <span className="text-[#64748B]">Base Salary</span>
              <span className="font-tabular text-right font-medium">₹{formatMoney(profile?.baseSalary)}</span>
              <span className="text-[#64748B]">HRA</span>
              <span className="font-tabular text-right font-medium">₹{formatMoney(profile?.hra)}</span>
              <span className="text-[#64748B]">Allowances</span>
              <span className="font-tabular text-right font-medium">₹{formatMoney(profile?.allowances)}</span>
              <span className="text-[#64748B]">PF / Tax Deductions</span>
              <span className="font-tabular text-right font-medium text-[#B91C1C]">
                -₹{formatMoney((profile?.pfDeduction || 0) + (profile?.taxDeduction || 0))}
              </span>
              <span className="border-t border-[#F1F3F6] pt-1 font-semibold text-[#0A2240]">
                Estimated Net
              </span>
              <span className="font-tabular border-t border-[#F1F3F6] pt-1 text-right font-bold text-[#0A2240]">
                ₹{formatMoney(profile?.netSalary)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
