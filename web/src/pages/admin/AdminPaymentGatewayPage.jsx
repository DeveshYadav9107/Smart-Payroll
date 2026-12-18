import { useEffect, useState } from 'react';
import { QrCode, UploadSimple } from '@phosphor-icons/react';
import { paymentApi } from '../../api/paymentApi.js';
import { extractApiError } from '../../api/authApi.js';

const EMPTY_FORM = {
  gatewayName: '',
  upiId: '',
  accountHolderName: '',
  bankName: '',
  accountNumber: '',
  ifscCode: '',
  instructions: '',
  isActive: true,
};

const ALLOWED_QR_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_QR_BYTES = 5 * 1024 * 1024;

export function AdminPaymentGatewayPage({ embedded = false } = {}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [configId, setConfigId] = useState(null);
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    paymentApi
      .getPaymentConfig()
      .then((res) => {
        if (!active) return;
        const cfg = res.data?.config;
        if (cfg) {
          setConfigId(cfg.id);
          setQrImageUrl(cfg.qrImageUrl || '');
          setForm({
            gatewayName: cfg.gatewayName || '',
            upiId: cfg.upiId || '',
            accountHolderName: cfg.accountHolderName || '',
            bankName: cfg.bankName || '',
            accountNumber: cfg.accountNumber || '',
            ifscCode: cfg.ifscCode || '',
            instructions: cfg.instructions || '',
            isActive: Boolean(cfg.isActive),
          });
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load payment gateway config.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateField = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await paymentApi.upsertPaymentConfig(form);
      const saved = res.data?.config;
      if (saved) {
        setConfigId(saved.id);
        setQrImageUrl(saved.qrImageUrl || '');
      }
      setSuccess(res.message || 'Payment gateway saved.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to save payment gateway config.'));
    } finally {
      setSaving(false);
    }
  };

  const handleQrUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setSuccess('');

    if (!ALLOWED_QR_TYPES.has(file.type)) {
      setError('Unsupported QR image format. Allowed: PNG, JPEG, WEBP.');
      return;
    }
    if (file.size > MAX_QR_BYTES) {
      setError('QR image must not exceed 5 MB.');
      return;
    }

    setUploadingQr(true);
    try {
      const res = await paymentApi.uploadQrImage(file);
      setQrImageUrl(res.data?.config?.qrImageUrl || '');
      setSuccess('Payment QR image uploaded to cloud storage.');
    } catch (err) {
      setError(extractApiError(err, 'QR image upload failed.'));
    } finally {
      setUploadingQr(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-xs text-slate-500">
        Loading payment gateway settings...
      </div>
    );
  }

  return (
    <section className="space-y-6">
      {!embedded && (
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Payment Gateway (Settings)</h1>
          <p className="text-xs text-[#64748B]">
            Configure school UPI, bank details, and cloud-hosted QR code shown to students during fee payment
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857]">
          {success}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* QR Upload Card */}
        <div className="prestige-card rounded-xl p-5">
          <h2 className="font-heading text-sm font-semibold text-[#0A2240]">Payment QR Code</h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            PNG, JPEG, or WEBP up to 5 MB (stored in S3/R2 cloud storage)
          </p>

          <div className="mt-4 flex h-48 items-center justify-center rounded-lg border border-dashed border-[#E6D5A9] bg-[#FAF9F6] p-3">
            {qrImageUrl ? (
              <img
                src={qrImageUrl}
                alt="Payment QR Code"
                className="max-h-40 max-w-full rounded object-contain"
              />
            ) : (
              <div className="text-center text-[#64748B]">
                <QrCode className="mx-auto mb-1.5 h-8 w-8 text-[#8C6A22]" weight="duotone" />
                <p className="text-xs">No QR code uploaded</p>
              </div>
            )}
          </div>

          <label
            className={`mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E6E8EC] bg-white px-4 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA] ${
              !configId || uploadingQr ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            <UploadSimple className="h-3.5 w-3.5 text-[#8C6A22]" />
            <span>{uploadingQr ? 'Uploading...' : 'Upload / Replace QR'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleQrUpload}
              disabled={!configId || uploadingQr}
              className="hidden"
            />
          </label>

          {!configId && (
            <p className="mt-2 text-[11px] text-amber-700">
              Save gateway details first to enable QR upload.
            </p>
          )}
        </div>

        {/* Gateway Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs lg:col-span-2"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Gateway Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. School Fee UPI / Bank"
                value={form.gatewayName}
                onChange={updateField('gatewayName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">UPI ID</label>
              <input
                type="text"
                placeholder="school@upi"
                value={form.upiId}
                onChange={updateField('upiId')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Account Holder Name
              </label>
              <input
                type="text"
                value={form.accountHolderName}
                onChange={updateField('accountHolderName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Bank Name</label>
              <input
                type="text"
                value={form.bankName}
                onChange={updateField('bankName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Account Number
              </label>
              <input
                type="text"
                value={form.accountNumber}
                onChange={updateField('accountNumber')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">IFSC Code</label>
              <input
                type="text"
                value={form.ifscCode}
                onChange={updateField('ifscCode')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Payment Instructions
              </label>
              <textarea
                rows={3}
                value={form.instructions}
                onChange={updateField('instructions')}
                placeholder="Instructions shown to students before submitting fee proof..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
              className="rounded border-slate-300"
            />
            <span>Gateway is active for student fee payments</span>
          </label>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-5 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Payment Gateway'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
