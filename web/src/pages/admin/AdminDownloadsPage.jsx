import { useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react';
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
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Downloads</h1>
          <p className="text-xs text-[#64748B]">
            Stream live PostgreSQL CSV exports directly from memory (zero server disk files)
          </p>
        </div>

        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240]"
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
            className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs text-[#0A2240]"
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
            className="prestige-card flex flex-col justify-between rounded-xl border-l-4 border-l-[#C89B3C] p-5"
          >
            <div>
              <h2 className="font-heading text-sm font-semibold text-[#0A2240]">{card.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{card.description}</p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#F1F3F6] pt-3">
              <span className="font-tabular text-[11px] text-[#64748B]">{card.filename}</span>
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
              >
                <DownloadSimple className="h-3.5 w-3.5" />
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
