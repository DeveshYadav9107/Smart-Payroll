import { useCallback, useEffect, useState } from 'react';
import { CreditCard, FileText } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { StudentPayFeeModal } from '../../components/StudentPayFeeModal.jsx';
import { StudentFeeReceiptModal } from '../../components/StudentFeeReceiptModal.jsx';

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

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">Fee Management</h1>
        <p className="text-xs text-slate-500">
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
        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#0B2545] bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Original Fees</p>
          <p className="mt-2 text-2xl font-bold text-[#0B2545]">
            ₹{money(summary.totalOriginalFees ?? summary.totalFees)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-emerald-600 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Scholarship Deducted</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            - ₹{money(summary.totalScholarshipDiscount)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-emerald-500 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total Paid (Verified)</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            ₹{money(summary.totalPaid)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Remaining Payable</p>
          <p className="mt-2 text-2xl font-bold text-[#85662D]">
            ₹{money(summary.totalPending)}
          </p>
        </div>
      </div>

      {/* Fee Records Table */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[#0B2545]">Fee Records</h2>
        <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-[#FAF6EC] text-[#0B2545]">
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
                      <td className="px-4 py-3 font-medium text-slate-700">
                        ₹{money(r.originalAmount ?? r.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        {Number(r.scholarshipDiscount || 0) > 0 ? (
                          <div>
                            <span className="font-semibold text-emerald-700">
                              - ₹{money(r.scholarshipDiscount)}
                            </span>
                            {r.scholarshipLabel && (
                              <p className="text-[10px] text-emerald-700/80">{r.scholarshipLabel}</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#0B2545]">
                        ₹{money(r.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-emerald-700">₹{money(r.paidAmount)}</td>
                      <td className="px-4 py-3 font-semibold text-[#0B2545]">
                        ₹{money(r.pendingAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={r.status} tone={statusTone(r.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status !== 'PAID' && r.pendingAmount > 0 ? (
                          <button
                            type="button"
                            onClick={() => setPayTarget(r)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#0B2545] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#123663]"
                          >
                            <CreditCard className="h-3 w-3 text-[#E3C68A]" /> Pay Fee
                          </button>
                        ) : (
                          <span className="text-slate-400">Settled</span>
                        )}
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
                      <td className="px-4 py-3 font-mono font-medium text-slate-800">
                        {p.receiptNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-800">{p.feeRecord?.feeTitle}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {money(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {p.paymentMethod} {p.transactionRef ? `• ${p.transactionRef}` : ''}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={p.status} tone={statusTone(p.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openReceipt(p.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E9F2] px-2.5 py-1 text-[11px] font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
                        >
                          <FileText className="h-3 w-3" /> View Receipt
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
