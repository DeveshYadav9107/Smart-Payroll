import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function StudentProfilePage() {
  const { refreshProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ phone: '', address: '', guardianPhone: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .getProfile()
      .then((res) => {
        if (!active) return;
        const p = res.data?.profile;
        setProfile(p);
        if (p) {
          setForm({
            phone: p.phone || '',
            address: p.address || '',
            guardianPhone: p.guardianPhone || '',
          });
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load profile.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveContact = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await studentApi.updateProfile(form);
      setProfile(res.data?.profile || profile);
      setSuccess(res.message || 'Contact info updated.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to update contact details.'));
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSuccess('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPEG, or WEBP image.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Profile photo must be 3 MB or smaller.');
      return;
    }
    setUploadingPhoto(true);
    try {
      const res = await studentApi.uploadPhoto(file);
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
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">My Profile</h1>
        <p className="text-xs text-slate-500">
          Academic details and editable contact information
        </p>
      </div>

      {/* Profile Photo & Read-Only Academic Info */}
      <div className="rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center gap-4 border-b border-slate-100 pb-4">
          {profile?.photoUrl ? (
            <img
              src={profile.photoUrl}
              alt={`${profile.firstName} ${profile.lastName}`}
              className="h-20 w-20 rounded-full border-4 border-[#DEBF81] object-cover shadow-sm"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#DEBF81] bg-[#0B2545] text-xl font-bold text-[#E3C68A] shadow-sm">
              {(profile?.firstName || 'S').charAt(0).toUpperCase()}
              {(profile?.lastName || '').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h2 className="text-sm font-bold text-[#0B2545]">
              {profile?.firstName} {profile?.lastName}
            </h2>
            <p className="text-xs text-slate-500">
              Class {profile?.className} — Section {profile?.section} • Roll #{profile?.rollNumber}
            </p>
            <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#FAF6EC] px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-[#F2E6CA]">
              <Camera className="h-3.5 w-3.5 text-[#85662D]" />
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

        <h2 className="mb-3 pb-1 text-sm font-semibold text-[#0B2545]">
          Academic Information (Read-Only)
        </h2>
        <dl className="grid gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
            <dt className="text-slate-500">Full Name</dt>
            <dd className="mt-0.5 font-semibold text-[#0B2545]">
              {profile?.firstName} {profile?.lastName}
            </dd>
          </div>
          <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
            <dt className="text-slate-500">Roll Number</dt>
            <dd className="mt-0.5 font-mono font-semibold text-[#0B2545]">
              {profile?.rollNumber}
            </dd>
          </div>
          <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
            <dt className="text-slate-500">Student Code</dt>
            <dd className="mt-0.5 font-mono text-[#0B2545]">{profile?.studentCode}</dd>
          </div>
          <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
            <dt className="text-slate-500">Class &amp; Section</dt>
            <dd className="mt-0.5 font-semibold text-[#0B2545]">
              {profile?.className} - {profile?.section}
            </dd>
          </div>
          <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
            <dt className="text-slate-500">Academic Year</dt>
            <dd className="mt-0.5 text-[#0B2545]">{profile?.academicYear}</dd>
          </div>
          <div className="rounded-lg border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
            <dt className="text-slate-500">Guardian</dt>
            <dd className="mt-0.5 text-[#0B2545]">{profile?.guardianName || '—'}</dd>
          </div>
        </dl>
      </div>

      <div className="max-w-xl">
        {/* Editable Contact Form */}
        <form
          onSubmit={handleSaveContact}
          className="space-y-4 rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs"
        >
          <h2 className="border-b border-slate-100 pb-2 text-sm font-semibold text-[#0B2545]">
            Update Contact Info
          </h2>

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

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Student Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Guardian Phone
            </label>
            <input
              type="text"
              value={form.guardianPhone}
              onChange={(e) => setForm((p) => ({ ...p, guardianPhone: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Contact Details'}
          </button>
        </form>
      </div>
    </section>
  );
}
