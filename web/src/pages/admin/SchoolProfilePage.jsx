import { useEffect, useState } from 'react';
import { Building2, Upload } from 'lucide-react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';

const EMPTY_FORM = {
  schoolName: '',
  schoolCode: '',
  academicYear: '',
  principalName: '',
  email: '',
  phone: '',
  website: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
};

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_LOGO_BYTES = 2 * 1024 * 1024;

export function SchoolProfilePage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [profileId, setProfileId] = useState(null);
  const [logoUrl, setLogoUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getSchoolProfile()
      .then((res) => {
        if (!active) return;
        const profile = res.data?.profile;
        if (profile) {
          setProfileId(profile.id);
          setLogoUrl(profile.logoUrl || '');
          setForm({
            schoolName: profile.schoolName || '',
            schoolCode: profile.schoolCode || '',
            academicYear: profile.academicYear || '',
            principalName: profile.principalName || '',
            email: profile.email || '',
            phone: profile.phone || '',
            website: profile.website || '',
            address: profile.address || '',
            city: profile.city || '',
            state: profile.state || '',
            pincode: profile.pincode || '',
          });
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to fetch school profile.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await adminApi.upsertSchoolProfile(form);
      const saved = res.data?.profile;
      if (saved) {
        setProfileId(saved.id);
        setLogoUrl(saved.logoUrl || '');
      }
      setSuccess(res.message || 'School profile saved.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to save school profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setSuccess('');

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError('Unsupported image format. Please choose PNG, JPEG, or WEBP.');
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setError('Logo file must not exceed 2 MB.');
      return;
    }

    setUploadingLogo(true);
    try {
      const res = await adminApi.uploadSchoolLogo(file);
      const updated = res.data?.profile;
      setLogoUrl(updated?.logoUrl || '');
      setSuccess('School logo uploaded to cloud storage.');
    } catch (err) {
      setError(extractApiError(err, 'Logo upload failed.'));
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-xs text-slate-500">
        Loading school profile...
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">School Profile</h1>
        <p className="text-xs text-slate-500">
          Configure institution details and cloud-hosted school logo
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

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Logo Card */}
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-[#0B2545]">Institution Logo</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            PNG, JPEG, or WEBP up to 2 MB (stored in S3/R2 cloud storage)
          </p>

          <div className="mt-4 flex h-40 items-center justify-center rounded-lg border border-dashed border-[#C5A059]/50 bg-[#FAF6EC]/40 p-3">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="School Logo"
                className="max-h-32 max-w-full rounded object-contain"
              />
            ) : (
              <div className="text-center text-slate-400">
                <Building2 className="mx-auto mb-1.5 h-8 w-8 text-[#85662D]" />
                <p className="text-xs">No logo uploaded yet</p>
              </div>
            )}
          </div>

          <label
            className={`mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E5E9F2] bg-white px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC] ${
              !profileId || uploadingLogo ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            <Upload className="h-3.5 w-3.5 text-[#85662D]" />
            <span>{uploadingLogo ? 'Uploading...' : 'Upload / Replace Logo'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoUpload}
              disabled={!profileId || uploadingLogo}
              className="hidden"
            />
          </label>

          {!profileId && (
            <p className="mt-2 text-[11px] text-amber-700">
              Save school profile details first to enable logo upload.
            </p>
          )}
        </div>

        {/* Profile Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs lg:col-span-2"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                School Name *
              </label>
              <input
                type="text"
                required
                value={form.schoolName}
                onChange={handleChange('schoolName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                School Code
              </label>
              <input
                type="text"
                value={form.schoolCode}
                onChange={handleChange('schoolCode')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Academic Year *
              </label>
              <input
                type="text"
                required
                placeholder="2026-2027"
                value={form.academicYear}
                onChange={handleChange('academicYear')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Principal Name
              </label>
              <input
                type="text"
                value={form.principalName}
                onChange={handleChange('principalName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Official Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={handleChange('email')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={handleChange('phone')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Website</label>
              <input
                type="url"
                placeholder="https://example.edu"
                value={form.website}
                onChange={handleChange('website')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={handleChange('address')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
              <input
                type="text"
                value={form.city}
                onChange={handleChange('city')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">State</label>
              <input
                type="text"
                value={form.state}
                onChange={handleChange('state')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Pincode</label>
              <input
                type="text"
                value={form.pincode}
                onChange={handleChange('pincode')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-5 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save School Profile'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
