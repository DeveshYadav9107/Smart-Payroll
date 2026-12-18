import { useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react';
import { adminApi } from '../api/adminApi.js';
import { extractApiError } from '../api/authApi.js';

export function CsvExportButton({
  endpoint,
  params = {},
  filename,
  label = 'Export CSV',
}) {
  const [downloading, setDownloading] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const handleDownload = async () => {
    setErrMsg('');
    setDownloading(true);
    try {
      const response = await adminApi.downloadCsv(endpoint, params);
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename || endpoint);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setErrMsg(extractApiError(err, 'CSV export failed.'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA] disabled:opacity-60"
      >
        <DownloadSimple className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
        <span>{downloading ? 'Exporting...' : label}</span>
      </button>
      {errMsg && <span className="mt-1 text-[10px] text-[#B91C1C]">{errMsg}</span>}
    </div>
  );
}
