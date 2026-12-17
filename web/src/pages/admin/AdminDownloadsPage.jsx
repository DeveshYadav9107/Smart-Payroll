import { useState } from 'react';
import { Download } from 'lucide-react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function AdminDownloadsPage() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getUTCMonth() + 1));
  const [year, setYear] = useState(String(now.getUTCFullYear()));
  const [downloadingKey, setDownloadingKey] = useState('');
  const [error, setError] = useState('');

  const triggerDownload = async ({ key, endpoint, params, fallbackFilename }) => {
    setError('');
    setDownloadingKey(key);
    try {
      const response = await adminApi.downloadCsv(endpoint, params);
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fallbackFilename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractApiError(err, 'Failed to download CSV export.'));
    } finally {
      setDownloadingKey('');
    }
  };

  const monthStr = String(month).padStart(2, '0');

  const cards = [
    {
      key: 'employees',
      title: 'Employees CSV',
      description: 'Complete master directory of staff IDs, roles, departments, and salary setup.',
      endpoint: 'employees.csv',
      params: {},
      filename: 'employees.csv',
    },
    {
      key: 'attendance',
      title: 'Monthly Attendance CSV',
      description: 'Daily punch-in, punch-out, work hours, and status logs for the selected month.',
      endpoint: 'attendance.csv',
      params: { month: Number(month), year: Number(year) },
      filename: `attendance-${year}-${monthStr}.csv`,
    },
    {
      key: 'payroll',
      title: 'Payroll Register CSV',
      description: 'Monthly earnings, PF, tax, absence deductions, net salary, and payout status.',
      endpoint: 'payroll.csv',
      params: { month: Number(month), year: Number(year) },
      filename: `payroll-${year}-${monthStr}.csv`,
    },
    {
      key: 'leaves',
      title: 'Leave Records CSV',
      description: 'All staff leave applications, dates, approval status, and remarks for the year.',
      endpoint: 'leaves.csv',
      params: { year: Number(year) },
      filename: `leaves-${year}.csv`,
    },
  ];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0B2545]">Downloads</h1>
          <p className="text-xs text-slate-500">
            Stream live PostgreSQL CSV exports directly from memory (zero server disk files)
          </p>
        </div>

        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            {MONTHS.map((m, idx) => (
              <option key={m} value={String(idx + 1)}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            {[now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1].map(
              (y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <div
            key={card.key}
            className="flex flex-col justify-between rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-5 shadow-xs"
          >
            <div>
              <h2 className="text-sm font-semibold text-[#0B2545]">{card.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{card.description}</p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="font-mono text-[11px] text-slate-500">{card.filename}</span>
              <button
                type="button"
                disabled={downloadingKey === card.key}
                onClick={() =>
                  triggerDownload({
                    key: card.key,
                    endpoint: card.endpoint,
                    params: card.params,
                    fallbackFilename: card.filename,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {downloadingKey === card.key ? 'Preparing...' : 'Download CSV'}
                </span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
