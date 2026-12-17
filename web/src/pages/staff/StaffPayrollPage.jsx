import { useCallback, useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { PayslipModal } from '../../components/PayslipModal.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function money(val) {
  return Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function StaffPayrollPage() {
  const currentYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(String(currentYear));
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const [receiptData, setReceiptData] = useState(null);

  const loadPayslips = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.listPayslips(year ? { year: Number(year) } : {});
      setPayslips(res.data?.payslips || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch payslips.'));
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    loadPayslips();
  }, [loadPayslips]);

  const openReceipt = async (id) => {
    setReceiptOpen(true);
    setReceiptLoading(true);
    setReceiptError('');
    setReceiptData(null);
    try {
      const res = await staffApi.getPayslipReceipt(id);
      setReceiptData(res.data || null);
    } catch (err) {
      setReceiptError(extractApiError(err, 'Unable to load payslip receipt.'));
    } finally {
      setReceiptLoading(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">Salary &amp; Payslip</h1>
          <p className="text-xs text-slate-500">
            View generated and paid monthly payslips with printable receipts
          </p>
        </div>

        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Years</option>
          {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-[#FAF6EC] text-[#0B2545]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Month / Year</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Payslip #</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Gross</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Deductions</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Net Salary</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Loading payslips...
                  </td>
                </tr>
              ) : payslips.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No published payslips found for this period.
                  </td>
                </tr>
              ) : (
                payslips.map((p) => {
                  const deductions =
                    Number(p.pfDeduction || 0) +
                    Number(p.taxDeduction || 0) +
                    Number(p.otherDeductions || 0);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {MONTHS[(p.month || 1) - 1]} {p.year}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {p.payslipNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{money(p.grossSalary)}</td>
                      <td className="px-4 py-3 text-rose-700">{money(deductions)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {money(p.netSalary)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={p.status}
                          tone={p.status === 'PAID' ? 'success' : 'warning'}
                        />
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PayslipModal
        isOpen={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        receipt={receiptData}
        loading={receiptLoading}
        error={receiptError}
      />
    </section>
  );
}
