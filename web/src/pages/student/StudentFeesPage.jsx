import { useCallback, useEffect, useState } from 'react';
import { CreditCard, DownloadSimple, FileText } from '@phosphor-icons/react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { StudentPayFeeModal } from '../../components/StudentPayFeeModal.jsx';
import { StudentFeeReceiptModal } from '../../components/StudentFeeReceiptModal.jsx';

function triggerBlobDownload(response, fallbackFilename) {
  const disposition = response.headers?.['content-disposition'] || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

function money(val) {
  return Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function statusTone(status) {
  if (status === 'PAID' || status === 'APPROVED') return 'success';
  if (status === 'PARTIAL' || status === 'UNDER_REVIEW' || status === 'PENDING') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function StudentFeesPage() {
  const [records, setRecords] = useState([]);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalOriginalFees: 0,
    totalScholarshipDiscount: 0,
    totalFees: 0,
    totalPaid: 0,
    totalPending: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [payTarget, setPayTarget] = useState(null);
  const [downloadingRecordId, setDownloadingRecordId] = useState('');

  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const [receiptData, setReceiptData] = useState(null);

  const loadFees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.listFees();
      setRecords(res.data?.records || []);
      setPayments(res.data?.payments || []);
      setSummary(
        res.data?.summary || {
          totalOriginalFees: 0,
          totalScholarshipDiscount: 0,
          totalFees: 0,
          totalPaid: 0,
          totalPending: 0,
        }
      );
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch fee details.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const openReceipt = async (paymentId) => {
    setReceiptOpen(true);
    setReceiptLoading(true);
    setReceiptError('');
    setReceiptData(null);
    try {
      const res = await studentApi.getFeeReceipt(paymentId);
      setReceiptData(res.data || null);
    } catch (err) {
      setReceiptError(extractApiError(err, 'Unable to load fee receipt.'));
    } finally {
      setReceiptLoading(false);
    }
  };

  const handleDownloadSingleStatement = async (record) => {
    setDownloadingRecordId(record.id);
    setError('');
    try {
      const res = await studentApi.downloadSingleFeeStatementBlob(record.id);
      const safeTitle = String(record.feeTitle || 'Fee').replace(/[^a-zA-Z0-9_-]/g, '_');
      triggerBlobDownload(res, `RMS_Fee_Statement_${safeTitle}.pdf`);
    } catch (err) {
      setError(extractApiError(err, 'Unable to download fee statement PDF.'));
    } finally {
      setDownloadingRecordId('');
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">Fee Management</h1>
        <p className="text-xs text-[#64748B]">
          View assigned fee records, pay via UPI/Bank/QR, and download payment receipts
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="prestige-card rounded-xl border-l-4 border-l-[#0A2240] p-4">
          <p className="text-xs text-[#64748B]">Original Fees</p>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#0A2240]">
            ₹{money(summary.totalOriginalFees ?? summary.totalFees)}
          </p>
        </div>
        <div className="prestige-card rounded-xl border-l-4 border-l-[#047857] p-4">
          <p className="text-xs text-[#64748B]">Scholarship Deducted</p>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#047857]">
            - ₹{money(summary.totalScholarshipDiscount)}
          </p>
        </div>
        <div className="prestige-card rounded-xl border-l-4 border-l-[#047857] p-4">
          <p className="text-xs text-[#64748B]">Total Paid (Verified)</p>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#047857]">
            ₹{money(summary.totalPaid)}
          </p>
        </div>
        <div className="prestige-card rounded-xl border-l-4 border-l-[#C89B3C] p-4">
          <p className="text-xs text-[#64748B]">Remaining Payable</p>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#8C6A22]">
            ₹{money(summary.totalPending)}
          </p>
        </div>
      </div>

      {/* Fee Records Table */}
      <div className="space-y-3">
        <h2 className="font-heading text-sm font-semibold text-[#0A2240]">Fee Records</h2>
        <div className="prestige-card overflow-hidden rounded-xl">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
              <thead className="bg-[#FAF9F6] text-[#0A2240]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Fee Title</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Due Date</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Original</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Less: Scholarship</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Net Payable</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Paid</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Balance Due</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-slate-500">
                      Loading fee records...
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-slate-500">
                      No fee records assigned yet.
                    </td>
                  </tr>
                ) : (
                  records.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-[#0B2545]">{r.feeTitle}</p>
                          <span className="rounded bg-[#FAF6EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#85662D] border border-[#C5A059]/30">
                            {r.feeCategory || 'TUITION'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">{r.academicYear}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {new Date(r.dueDate).toLocaleDateString(undefined, { timeZone: 'UTC' })}
                      </td>
                      <td className="font-tabular px-4 py-3 font-medium text-[#334155]">
                        ₹{money(r.originalAmount ?? r.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        {Number(r.scholarshipDiscount || 0) > 0 ? (
                          <div>
                            <span className="font-tabular font-semibold text-[#047857]">
                              - ₹{money(r.scholarshipDiscount)}
                            </span>
                            {r.scholarshipLabel && (
                              <p className="text-[10px] text-[#047857]/80">{r.scholarshipLabel}</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="font-tabular px-4 py-3 font-semibold text-[#0A2240]">
                        ₹{money(r.totalAmount)}
                      </td>
                      <td className="font-tabular px-4 py-3 text-[#047857]">₹{money(r.paidAmount)}</td>
                      <td className="font-tabular px-4 py-3 font-semibold text-[#0A2240]">
                        ₹{money(r.pendingAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={r.status} tone={statusTone(r.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {r.status !== 'PAID' && r.pendingAmount > 0 && (
                            <button
                              type="button"
                              onClick={() => setPayTarget(r)}
                              className="inline-flex items-center gap-1 rounded-md bg-[#0A2240] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#13345E]"
                            >
                              <CreditCard className="h-3.5 w-3.5 text-[#E8CA7A]" /> Pay Fee
                            </button>
                          )}
                          {(r.status === 'PAID' || r.status === 'PARTIAL' || Number(r.paidAmount || 0) > 0) ? (
                            <button
                              type="button"
                              disabled={downloadingRecordId === r.id}
                              onClick={() => handleDownloadSingleStatement(r)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E6D5A9] bg-[#FBF6EA] px-2.5 py-1.5 text-[11px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C] disabled:opacity-50"
                            >
                              <DownloadSimple className="h-3.5 w-3.5 text-[#8C6A22]" />
                              <span>
                                {downloadingRecordId === r.id ? 'Generating...' : 'Fee Statement'}
                              </span>
                            </button>
                          ) : (
                            r.status === 'PAID' && <span className="text-slate-400">Settled</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Payment History Table */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[#0B2545]">Payment History</h2>
        <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-[#FAF6EC] text-[#0B2545]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Receipt #</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Fee</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Method / Ref</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-5 text-center text-slate-500">
                      No payments submitted yet.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="font-tabular px-4 py-3 font-medium text-[#0A2240]">
                        {p.receiptNumber}
                      </td>
                      <td className="px-4 py-3 text-[#334155]">{p.feeRecord?.feeTitle}</td>
                      <td className="font-tabular px-4 py-3 font-semibold text-[#0A2240]">
                        ₹{money(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-[#64748B]">
                        {p.paymentMethod} {p.transactionRef ? `• ${p.transactionRef}` : ''}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={p.status} tone={statusTone(p.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openReceipt(p.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E6E8EC] px-2.5 py-1 text-[11px] font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                        >
                          <FileText className="h-3.5 w-3.5" /> View Receipt
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <StudentPayFeeModal
        isOpen={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        feeRecord={payTarget}
        onSuccess={() => {
          setNotice('Payment submitted and marked UNDER_REVIEW pending admin verification.');
          loadFees();
        }}
      />

      <StudentFeeReceiptModal
        isOpen={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        receipt={receiptData}
        loading={receiptLoading}
        error={receiptError}
      />
    </section>
  );
}
