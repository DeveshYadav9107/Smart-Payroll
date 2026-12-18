import { useEffect, useState } from 'react';
import { QrCode } from '@phosphor-icons/react';
import { studentApi } from '../api/studentApi.js';
import { extractApiError } from '../api/authApi.js';
import { ModalShell } from './ModalShell.jsx';

const PAYMENT_METHODS = ['UPI', 'BANK_TRANSFER', 'NEFT_IMPS', 'CASH_COUNTER', 'CARD'];
const ALLOWED_PROOF_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);
const MAX_PROOF_BYTES = 5 * 1024 * 1024;

export function StudentPayFeeModal({ isOpen, onClose, feeRecord, onSuccess }) {
  const [config, setConfig] = useState(null);
  const [configLoading, setConfigLoading] = useState(false);

  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !feeRecord) return;
    setAmount(String(feeRecord.pendingAmount ?? ''));
    setPaymentMethod('UPI');
    setTransactionRef('');
    setFile(null);
    setError('');
    setConfigLoading(true);
    studentApi
      .getPaymentConfig()
      .then((res) => setConfig(res.data?.config || null))
      .catch(() => setConfig(null))
      .finally(() => setConfigLoading(false));
  }, [isOpen, feeRecord]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (file) {
      if (!ALLOWED_PROOF_TYPES.has(file.type)) {
        setError('Unsupported proof format. Allowed: PNG, JPEG, WEBP, PDF.');
        return;
      }
      if (file.size > MAX_PROOF_BYTES) {
        setError('Proof file must not exceed 5 MB.');
        return;
      }
    }

    setSubmitting(true);
    try {
      await studentApi.submitFeePayment({
        feeRecordId: feeRecord.id,
        amount: Number(amount),
        paymentMethod,
        transactionRef: transactionRef.trim(),
        file,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit fee payment.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={feeRecord ? `Pay Fee — ${feeRecord.feeTitle}` : 'Pay Fee'}
      subtitle={
        feeRecord
          ? `Remaining Due: ${Number(feeRecord.pendingAmount || 0).toFixed(2)}`
          : undefined
      }
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Payment Gateway Info Box */}
        <div className="rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] p-4">
          <div className="mb-2 flex items-center gap-2">
            <QrCode className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
            <h3 className="font-heading text-xs font-semibold text-[#0A2240]">
              Official School Payment Details
            </h3>
          </div>

          {configLoading ? (
            <p className="text-xs text-slate-500">Loading payment details...</p>
          ) : !config ? (
            <p className="text-xs text-amber-700">
              Payment gateway instructions are not configured yet. You may still submit a
              payment reference below.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1 text-xs sm:col-span-2">
                <p>
                  <span className="text-slate-500">Gateway:</span>{' '}
                  <strong>{config.gatewayName}</strong>
                </p>
                {config.upiId && (
                  <p>
                    <span className="text-slate-500">UPI ID:</span>{' '}
                    <span className="font-mono font-semibold text-slate-900">{config.upiId}</span>
                  </p>
                )}
                {config.bankName && (
                  <p>
                    <span className="text-slate-500">Bank:</span> {config.bankName}
                  </p>
                )}
                {config.accountHolderName && (
                  <p>
                    <span className="text-slate-500">Account Holder:</span>{' '}
                    {config.accountHolderName}
                  </p>
                )}
                {config.accountNumber && (
                  <p>
                    <span className="text-slate-500">Account #:</span>{' '}
                    <span className="font-mono">{config.accountNumber}</span>
                    {config.ifscCode ? ` (${config.ifscCode})` : ''}
                  </p>
                )}
                {config.instructions && (
                  <p className="pt-1 text-slate-600">{config.instructions}</p>
                )}
              </div>

              {config.qrImageUrl && (
                <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white p-2">
                  <img
                    src={config.qrImageUrl}
                    alt="Payment QR Code"
                    className="h-28 w-28 object-contain"
                  />
                  <span className="mt-1 text-[10px] text-slate-500">Scan to Pay</span>
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Amount to Pay *
              </label>
              <input
                type="number"
                required
                min={0.01}
                max={feeRecord?.pendingAmount || undefined}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Transaction Reference / UTR Number
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g. UTR123456789"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Payment Proof Screenshot / PDF (Optional, max 5 MB)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Payment for Verification'}
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}
