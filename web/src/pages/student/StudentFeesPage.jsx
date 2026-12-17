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
  const [summary, setSummary] = useState({ totalFees: 0, totalPaid: 0, totalPending: 0 });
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
      setSummary(res.data?.summary || { totalFees: 0, totalPaid: 0, totalPending: 0 });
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
        <h1 className="text-lg font-semibold text-slate-900">Fee Management</h1>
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
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total Assigned Fees</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {money(summary.totalFees)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total Paid (Verified)</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-700">
            {money(summary.totalPaid)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total Pending Balance</p>
          <p className="mt-2 text-2xl font-semibold text-amber-700">
            {money(summary.totalPending)}
          </p>
        </div>
      </div>

      {/* Fee Records Table */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Fee Records</h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Fee Title</th>
                  <th className="px-4 py-3 font-semibold">Due Date</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Paid</th>
                  <th className="px-4 py-3 font-semibold">Balance</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                      Loading fee records...
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                      No fee records assigned yet.
                    </td>
                  </tr>
                ) : (
                  records.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{r.feeTitle}</p>
                        <p className="text-[11px] text-slate-500">{r.academicYear}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {new Date(r.dueDate).toLocaleDateString(undefined, { timeZone: 'UTC' })}
                      </td>
                      <td className="px-4 py-3 font-medium">{money(r.totalAmount)}</td>
                      <td className="px-4 py-3 text-emerald-700">{money(r.paidAmount)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {money(r.pendingAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={r.status} tone={statusTone(r.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status !== 'PAID' && r.pendingAmount > 0 ? (
                          <button
                            type="button"
                            onClick={() => setPayTarget(r)}
                            className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-amber-700"
                          >
                            <CreditCard className="h-3 w-3" /> Pay Fee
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
        <h2 className="text-sm font-semibold text-slate-900">Payment History</h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Receipt #</th>
                  <th className="px-4 py-3 font-semibold">Fee</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Method / Ref</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Receipt</th>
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
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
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
