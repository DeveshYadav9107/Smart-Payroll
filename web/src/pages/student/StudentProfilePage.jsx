import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { authApi, extractApiError } from '../../api/authApi.js';

export function StudentProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ phone: '', address: '', guardianPhone: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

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

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwSaving(true);
    try {
      const res = await authApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwSuccess(res.message || 'Password updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwError(extractApiError(err, 'Failed to change password.'));
    } finally {
      setPwSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
        Loading profile...
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">My Profile</h1>
        <p className="text-xs text-slate-500">
          Academic details, editable contact information, and account password
        </p>
      </div>

      {/* Read-Only Academic Info */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-3 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          Academic Information (Read-Only)
        </h2>
        <dl className="grid gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-slate-500">Full Name</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {profile?.firstName} {profile?.lastName}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-slate-500">Roll Number</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {profile?.rollNumber}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-slate-500">Student Code</dt>
            <dd className="mt-0.5 font-mono text-slate-900">{profile?.studentCode}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-slate-500">Class &amp; Section</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {profile?.className} - {profile?.section}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-slate-500">Academic Year</dt>
            <dd className="mt-0.5 text-slate-900">{profile?.academicYear}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-slate-500">Guardian</dt>
            <dd className="mt-0.5 text-slate-900">{profile?.guardianName || '—'}</dd>
          </div>
        </dl>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Editable Contact Form */}
        <form
          onSubmit={handleSaveContact}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h2 className="border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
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
            className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Contact Details'}
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Lock className="h-4 w-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-slate-900">Change Password</h2>
          </div>

          {pwError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {pwSuccess}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Current Password
            </label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.confirmPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={pwSaving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {pwSaving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </section>
  );
}
