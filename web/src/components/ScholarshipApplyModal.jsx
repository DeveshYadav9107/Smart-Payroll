import { useEffect, useState } from 'react';
import { CheckCircle, CurrencyInr, QrCode, UploadSimple } from '@phosphor-icons/react';
import { studentApi } from '../api/studentApi.js';
import { extractApiError } from '../api/authApi.js';
import { ModalShell } from './ModalShell.jsx';

const ALLOWED_PROOF_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);
const MAX_PROOF_BYTES = 5 * 1024 * 1024;

function money(v) {
  return Number(v || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function ScholarshipApplyModal({
  isOpen,
  onClose,
  scheme,
  paymentConfig = null,
  onSuccess,
}) {
  const [feePaymentMode, setFeePaymentMode] = useState('ONLINE');
  const [feeTransactionRef, setFeeTransactionRef] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFeePaymentMode('ONLINE');
    setFeeTransactionRef('');
    setFile(null);
    setError('');
  }, [isOpen, scheme?.id]);

  if (!scheme) return null;

  const applicationFee = Number(scheme.applicationFee || 0);
  const isPaidScheme = applicationFee > 0;

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError('');

    if (isPaidScheme && feePaymentMode === 'ONLINE') {
      if (!feeTransactionRef.trim() && !file) {
        setError('Please enter Transaction Ref / UTR number or attach payment proof.');
        return;
      }
      if (file) {
        if (!ALLOWED_PROOF_TYPES.has(file.type)) {
          setError('Unsupported proof file format. Allowed: PNG, JPEG, WEBP, PDF.');
          return;
        }
        if (file.size > MAX_PROOF_BYTES) {
          setError('Proof file size must not exceed 5 MB.');
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const res = await studentApi.applyScholarship({
        schemeId: scheme.id,
        ...(isPaidScheme
          ? {
              feePaymentMode,
              feeTransactionRef: feeTransactionRef.trim() || undefined,
              file: feePaymentMode === 'ONLINE' ? file : undefined,
            }
          : {}),
        confirmed: true,
      });
      onSuccess?.(res);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to submit scholarship application.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Confirm Scholarship Application"
      subtitle={`${scheme.code} — ${scheme.title}`}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        {/* Scheme Summary */}
        <div className="rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-heading text-sm font-bold text-[#0A2240]">{scheme.title}</p>
              <p className="text-[11px] text-[#64748B]">
                Max Concession:{' '}
                <strong className="text-[#047857]">
                  {scheme.discountType === 'PERCENTAGE'
                    ? `${scheme.maxDiscountValue}%`
                    : `₹${money(scheme.maxDiscountValue)}`}
                </strong>{' '}
                • Category: <strong>{scheme.applicableFeeCategory}</strong>
              </p>
            </div>
            <div className="rounded-lg border border-[#E6D5A9] bg-white px-3 py-1.5 text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Application Fee
              </p>
              <p className="font-tabular text-sm font-bold text-[#0A2240]">
                {isPaidScheme ? `₹${money(applicationFee)}` : 'Free (₹0)'}
              </p>
            </div>
          </div>
          {scheme.eligibilityCriteria && (
            <p className="mt-2 border-t border-[#E6D5A9]/70 pt-2 text-[11px] text-[#334155]">
              <strong>Eligibility:</strong> {scheme.eligibilityCriteria}
            </p>
          )}
        </div>

        {/* Payment Section when Fee > 0 */}
        {isPaidScheme ? (
          <div className="space-y-3 rounded-xl border border-[#E6E8EC] bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2240]">
              <CurrencyInr className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
              <span>Select Application Fee Payment Mode</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { key: 'ONLINE', title: 'Online (UPI / Bank / QR)', sub: 'Upload UTR & proof' },
                { key: 'OFFLINE', title: 'Offline (School Counter)', sub: 'Pay cash at office' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setFeePaymentMode(m.key)}
                  className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                    feePaymentMode === m.key
                      ? 'border-[#0A2240] bg-[#FAF9F6] ring-1 ring-[#C89B3C]'
                      : 'border-[#E6E8EC] bg-white hover:border-[#C89B3C]'
                  }`}
                >
                  <p className="font-semibold text-[#0A2240]">{m.title}</p>
                  <p className="mt-0.5 text-[10px] text-[#64748B]">{m.sub}</p>
                </button>
              ))}
            </div>

            {feePaymentMode === 'ONLINE' ? (
              <div className="space-y-3 rounded-xl border border-[#E6D5A9] bg-[#FBF6EA]/60 p-3.5 text-xs">
                {paymentConfig ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 text-[11px] text-[#334155]">
                      <p className="inline-flex items-center gap-1 font-semibold text-[#0A2240]">
                        <QrCode className="h-3.5 w-3.5 text-[#8C6A22]" weight="duotone" />
                        <span>{paymentConfig.gatewayName || 'School Accounts'}</span>
                      </p>
                      {paymentConfig.upiId && (
                        <p>
                          UPI ID: <span className="font-tabular font-semibold">{paymentConfig.upiId}</span>
                        </p>
                      )}
                      {paymentConfig.bankName && (
                        <p>
                          Bank: {paymentConfig.bankName} ({paymentConfig.accountNumber || '-'})
                        </p>
                      )}
                    </div>
                    {paymentConfig.qrImageUrl && (
                      <img
                        src={paymentConfig.qrImageUrl}
                        alt="School Payment QR"
                        className="h-20 w-20 rounded-lg border border-[#E6D5A9] bg-white object-contain p-1"
                      />
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#64748B]">
                    Pay ₹{money(applicationFee)} via School UPI / Bank transfer and enter your
                    reference below.
                  </p>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Transaction Reference / UTR Number
                  </label>
                  <input
                    type="text"
                    value={feeTransactionRef}
                    onChange={(e) => setFeeTransactionRef(e.target.value)}
                    placeholder="e.g. UTR40291839201"
                    className="w-full rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Upload Payment Screenshot / Receipt (PNG, JPG, WEBP, PDF)
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed border-[#C89B3C] bg-white px-3 py-2 text-xs text-[#334155] hover:bg-[#FAF9F6]">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <UploadSimple className="h-4 w-4 shrink-0 text-[#8C6A22]" />
                      <span className="truncate">
                        {file ? file.name : 'Choose proof file (optional if UTR entered)'}
                      </span>
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
                <p>
                  Pay <strong className="font-tabular">₹{money(applicationFee)}</strong> at the
                  School Accounts Counter. Your registration will remain{' '}
                  <strong>Pending Verification</strong> until Administration marks your fee as Paid.
                </p>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#0A2240]">
                    Counter Slip / Reference (Optional)
                  </label>
                  <input
                    type="text"
                    value={feeTransactionRef}
                    onChange={(e) => setFeeTransactionRef(e.target.value)}
                    placeholder="Optional receipt slip note"
                    className="w-full rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240] focus:border-[#C89B3C] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs text-[#047857]">
            No application fee is required for this scheme. Click <strong>Confirm &amp; Apply</strong>{' '}
            to submit your application for administrator review.
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-[#F1F3F6] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155] transition-colors hover:bg-[#FAF9F6]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
          >
            <CheckCircle className="h-4 w-4 text-[#E8CA7A]" weight="fill" />
            <span>{submitting ? 'Submitting...' : 'Confirm & Apply'}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
