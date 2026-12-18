import { ArrowSquareOut, Printer } from '@phosphor-icons/react';
import { ModalShell } from './ModalShell.jsx';
import { StatusBadge } from './StatusBadge.jsx';

function money(val) {
  return Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function statusTone(status) {
  if (status === 'APPROVED') return 'success';
  if (status === 'PENDING') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function StudentFeeReceiptModal({
  isOpen,
  onClose,
  receipt,
  loading = false,
  error = '',
}) {
  const payment = receipt?.payment;
  const feeRecord = receipt?.feeRecord;
  const student = receipt?.student;
  const school = receipt?.school;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={payment ? `Fee Receipt — ${payment.receiptNumber}` : 'Fee Receipt'}
      maxWidth="max-w-xl"
    >
      {loading ? (
        <div className="py-10 text-center text-xs text-slate-500">Loading receipt...</div>
      ) : error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      ) : !payment || !student ? (
        <div className="py-8 text-center text-xs text-slate-500">No receipt data found.</div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 print:border-0 print:p-0">
            {/* School Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={school?.logoUrl || '/rms-logo.png'}
                  alt="School Logo"
                  className="h-12 w-12 rounded object-contain"
                />
                <div>
                  <h3 className="font-heading text-base font-bold text-[#0A2240]">
                    {school?.schoolName || 'RMS World School'}
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    {[school?.address, school?.city, school?.state]
                      .filter(Boolean)
                      .join(', ') || 'Official Student Fee Receipt • RMS Group of Institutions'}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <StatusBadge label={payment.status} tone={statusTone(payment.status)} />
                <p className="font-tabular mt-1 text-xs font-semibold text-[#334155]">
                  {payment.receiptNumber}
                </p>
              </div>
            </div>

            {/* Student & Payment Details */}
            <div className="grid gap-3 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-2">
              <div className="space-y-1">
                <p>
                  <span className="text-slate-500">Student:</span>{' '}
                  <strong>
                    {student.firstName} {student.lastName}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Roll Number:</span>{' '}
                  <span className="font-mono">{student.rollNumber}</span>
                </p>
                <p>
                  <span className="text-slate-500">Class:</span> {student.className} -{' '}
                  {student.section}
                </p>
              </div>
              <div className="space-y-1">
                <p>
                  <span className="text-slate-500">Paid Date:</span>{' '}
                  {new Date(payment.paidAt).toLocaleDateString()}
                </p>
                <p>
                  <span className="text-slate-500">Method:</span> {payment.paymentMethod}
                </p>
                <p>
                  <span className="text-slate-500">Transaction Ref:</span>{' '}
                  <span className="font-mono">{payment.transactionRef || '—'}</span>
                </p>
              </div>
            </div>

            {/* Fee Breakdown */}
            <div className="rounded-lg border border-slate-200 p-3 text-xs">
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Fee Description</span>
                <span className="font-semibold text-slate-900">
                  {feeRecord?.feeTitle} ({feeRecord?.academicYear})
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Original Fee Amount</span>
                <span className="font-tabular">₹{money(feeRecord?.originalAmount ?? feeRecord?.totalAmount)}</span>
              </div>
              {Number(feeRecord?.scholarshipDiscount || 0) > 0 && (
                <div className="flex justify-between py-1 text-[#047857]">
                  <span>
                    Less: Scholarship Concession
                    {feeRecord?.scholarshipLabel ? ` (${feeRecord.scholarshipLabel})` : ''}
                  </span>
                  <span className="font-tabular font-semibold">- ₹{money(feeRecord.scholarshipDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between py-1 font-medium text-[#0A2240]">
                <span>Net Payable Fee</span>
                <span className="font-tabular">₹{money(feeRecord?.totalAmount)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Total Paid</span>
                <span className="font-tabular font-medium text-[#047857]">₹{money(feeRecord?.paidAmount)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Remaining Balance</span>
                <span className="font-tabular">₹{money(feeRecord?.pendingAmount)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-[#0A2240]">
                <span>Amount Submitted (This Receipt)</span>
                <span className="font-tabular">₹{money(payment.amount)}</span>
              </div>
            </div>

            {payment.proofImageUrl && (
              <div className="print:hidden">
                <a
                  href={payment.proofImageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0A2240] hover:text-[#8C6A22] hover:underline"
                >
                  <ArrowSquareOut className="h-3.5 w-3.5 text-[#C89B3C]" />
                  <span>View Uploaded Payment Proof</span>
                </a>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-medium text-[#334155] transition-colors hover:bg-[#FAF9F6]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#13345E]"
            >
              <Printer className="h-3.5 w-3.5 text-[#E8CA7A]" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}
