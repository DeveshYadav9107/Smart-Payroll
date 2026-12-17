import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function formatInr(val) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(val || 0));
}

function formatDate(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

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

export function StudentFeeStatementPage() {
  const [statements, setStatements] = useState([]);
  const [liveSummary, setLiveSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState('');
  const [error, setError] = useState('');

  const loadStatements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.listFeeStatements();
      setStatements(res.data?.statements || []);
      setLiveSummary(res.data?.liveSummary || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch fee statements.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatements();
  }, [loadStatements]);

  const handleDownloadLive = async () => {
    setDownloadingId('live');
    setError('');
    try {
      const res = await studentApi.downloadLiveFeeStatementBlob();
      triggerBlobDownload(res, 'RMS_Consolidated_Fee_Statement.pdf');
    } catch (err) {
      setError(extractApiError(err, 'Unable to download consolidated PDF statement.'));
    } finally {
      setDownloadingId('');
    }
  };

  const handleDownloadIssued = async (stmt) => {
    setDownloadingId(stmt.id);
    setError('');
    try {
      const res = await studentApi.downloadFeeStatementBlob(stmt.id);
      triggerBlobDownload(res, `RMS_Fee_Statement_${stmt.statementNumber}.pdf`);
    } catch (err) {
      setError(extractApiError(err, 'Unable to download PDF fee statement.'));
    } finally {
      setDownloadingId('');
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">Fee Statements</h1>
        <p className="text-xs text-slate-500">
          Download official PDF fee statements showing original fees, scholarships, payments, and
          balance due
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Live Consolidated Fee Statement Card */}
      <div className="rounded-2xl border border-[#C5A059]/60 bg-gradient-to-br from-[#FAF6EC] to-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B2545] text-[#E3C68A]">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B2545]">
                Current Consolidated Fee Statement (Live)
              </h2>
              <p className="text-xs text-slate-600">
                Academic Year: {liveSummary?.academicYear || '-'} • Reflects all approved fee
                payments and scholarships up to this moment
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadLive}
            disabled={loading || downloadingId === 'live'}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B2545] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#123663] disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#DEBF81]" />
            {downloadingId === 'live' ? 'Generating PDF...' : 'Download Current Statement (PDF)'}
          </button>
        </div>

        {liveSummary && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-[#E5E9F2] bg-white p-3">
              <p className="text-[11px] text-slate-500">Original Fees</p>
              <p className="mt-1 text-sm font-bold text-[#0B2545]">
                {formatInr(liveSummary.totalFees)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E9F2] bg-white p-3">
              <p className="text-[11px] text-slate-500">Scholarship</p>
              <p className="mt-1 text-sm font-bold text-emerald-700">
                -{formatInr(liveSummary.totalScholarship)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E9F2] bg-white p-3">
              <p className="text-[11px] text-slate-500">Net Payable</p>
              <p className="mt-1 text-sm font-bold text-[#0B2545]">
                {formatInr(liveSummary.netPayable)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E9F2] bg-white p-3">
              <p className="text-[11px] text-slate-500">Total Paid</p>
              <p className="mt-1 text-sm font-bold text-emerald-700">
                {formatInr(liveSummary.totalPaid)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E9F2] bg-white p-3">
              <p className="text-[11px] text-slate-500">Balance Due</p>
              <p
                className={`mt-1 text-sm font-bold ${
                  Number(liveSummary.balanceDue) > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {formatInr(liveSummary.balanceDue)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Admin-Issued Statements List */}
      <div className="overflow-hidden rounded-2xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="border-b border-[#E5E9F2] bg-[#FAF6EC]/70 px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#0B2545]">
          Admin-Issued Official Fee Statements ({statements.length})
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading official statements...
          </div>
        ) : statements.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No archived official statements issued by Administration yet. You can always download
            your live consolidated statement PDF above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E5E9F2] text-left text-xs">
              <thead className="bg-[#FAF6EC] text-[#0B2545]">
                <tr>
                  <th className="px-4 py-3 font-bold uppercase">Statement #</th>
                  <th className="px-4 py-3 font-bold uppercase">Title</th>
                  <th className="px-4 py-3 font-bold uppercase">Year</th>
                  <th className="px-4 py-3 font-bold uppercase">Net Payable</th>
                  <th className="px-4 py-3 font-bold uppercase">Paid</th>
                  <th className="px-4 py-3 font-bold uppercase">Balance</th>
                  <th className="px-4 py-3 font-bold uppercase">Issued On</th>
                  <th className="px-4 py-3 text-right font-bold uppercase">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {statements.map((stmt) => (
                  <tr key={stmt.id} className="hover:bg-[#FAF6EC]/30">
                    <td className="px-4 py-3 font-mono font-bold text-[#85662D]">
                      {stmt.statementNumber}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0B2545]">
                      <div>{stmt.title}</div>
                      {Number(stmt.totalScholarship) > 0 && (
                        <div className="text-[11px] text-emerald-700">
                          Includes -{formatInr(stmt.totalScholarship)} scholarship
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{stmt.academicYear}</td>
                    <td className="px-4 py-3 font-semibold text-[#0B2545]">
                      {formatInr(stmt.netPayable)}
                    </td>
                    <td className="px-4 py-3 text-emerald-700">{formatInr(stmt.totalPaid)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={formatInr(stmt.balanceDue)}
                        tone={Number(stmt.balanceDue) > 0 ? 'danger' : 'success'}
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(stmt.issuedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadIssued(stmt)}
                        disabled={downloadingId === stmt.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#FAF6EC] px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-[#F2E6CA] disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5 text-[#85662D]" />
                        {downloadingId === stmt.id ? 'Wait...' : 'Download PDF'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
