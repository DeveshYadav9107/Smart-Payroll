import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Plus, Search, Trash2 } from 'lucide-react';
import { adminApi } from '../../../api/adminApi.js';
import { extractApiError } from '../../../api/authApi.js';
import { ModalShell } from '../../../components/ModalShell.jsx';
import { StatusBadge } from '../../../components/StatusBadge.jsx';

function money(val) {
  return Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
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

export function FeeStatementsTab() {
  const [statements, setStatements] = useState([]);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    academicYear: '2026-2027',
    title: '',
    remarks: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [downloadingId, setDownloadingId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [stmtRes, stuRes] = await Promise.all([
        adminApi.listFeeStatements(search.trim() ? { search: search.trim() } : {}),
        adminApi.listStudents({ page: 1, limit: 100, isActive: 'true' }),
      ]);
      setStatements(stmtRes.data?.statements || []);
      const stuList = stuRes.data?.students || [];
      setStudents(stuList);
      setForm((p) => ({
        ...p,
        studentId: p.studentId || stuList[0]?.id || '',
        academicYear: p.academicYear || stuList[0]?.academicYear || '2026-2027',
      }));
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch fee statements.'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setNotice('');
    try {
      const res = await adminApi.generateFeeStatement({
        studentId: form.studentId,
        academicYear: form.academicYear.trim(),
        title: form.title.trim() || null,
        remarks: form.remarks.trim() || null,
      });
      setModalOpen(false);
      setForm((p) => ({ ...p, title: '', remarks: '' }));
      setNotice(res.message || 'Official fee statement issued.');
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to generate fee statement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (stmt) => {
    setDownloadingId(stmt.id);
    setError('');
    try {
      const res = await adminApi.downloadFeeStatementBlob(stmt.id);
      triggerBlobDownload(res, `RMS_Fee_Statement_${stmt.statementNumber}.pdf`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to download PDF statement.'));
    } finally {
      setDownloadingId('');
    }
  };

  const handleDelete = async (stmt) => {
    if (!window.confirm(`Delete statement ${stmt.statementNumber}?`)) return;
    setError('');
    try {
      await adminApi.deleteFeeStatement(stmt.id);
      setNotice('Fee statement deleted.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete fee statement.'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search statement # or student..."
            className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-9 text-xs"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#123663]"
        >
          <Plus className="h-4 w-4 text-[#DEBF81]" />
          <span>Generate Official Statement</span>
        </button>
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

      <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="flex items-center gap-2 border-b border-[#E5E9F2] bg-[#FAF6EC]/70 px-4 py-2.5 text-xs font-bold text-[#0B2545]">
          <FileSpreadsheet className="h-4 w-4 text-[#85662D]" />
          Issued Official Fee Statements ({statements.length})
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-[#FAF6EC] text-[#0B2545]">
              <tr>
                <th className="px-4 py-3 font-bold uppercase">Statement #</th>
                <th className="px-4 py-3 font-bold uppercase">Student</th>
                <th className="px-4 py-3 font-bold uppercase">Year / Title</th>
                <th className="px-4 py-3 font-bold uppercase">Original</th>
                <th className="px-4 py-3 font-bold uppercase">Scholarship</th>
                <th className="px-4 py-3 font-bold uppercase">Net Payable</th>
                <th className="px-4 py-3 font-bold uppercase">Paid</th>
                <th className="px-4 py-3 font-bold uppercase">Balance</th>
                <th className="px-4 py-3 text-right font-bold uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-6 text-center text-slate-500">
                    Loading fee statements...
                  </td>
                </tr>
              ) : statements.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-6 text-center text-slate-500">
                    No fee statements generated yet.
                  </td>
                </tr>
              ) : (
                statements.map((stmt) => (
                  <tr key={stmt.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold text-[#85662D]">
                      {stmt.statementNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B2545]">
                        {stmt.student?.firstName} {stmt.student?.lastName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {stmt.student?.rollNumber} • {stmt.student?.className}-{stmt.student?.section}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0B2545]">{stmt.title}</p>
                      <p className="text-[11px] text-slate-500">{stmt.academicYear}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{money(stmt.totalFees)}</td>
                    <td className="px-4 py-3 text-emerald-700">
                      -{money(stmt.totalScholarship)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0B2545]">
                      {money(stmt.netPayable)}
                    </td>
                    <td className="px-4 py-3 text-emerald-700">{money(stmt.totalPaid)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={money(stmt.balanceDue)}
                        tone={Number(stmt.balanceDue) > 0 ? 'danger' : 'success'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownload(stmt)}
                          disabled={downloadingId === stmt.id}
                          className="inline-flex items-center gap-1 rounded-md border border-[#C5A059] bg-[#FAF6EC] px-2.5 py-1 text-[11px] font-semibold text-[#0B2545] hover:bg-[#F2E6CA]"
                        >
                          <Download className="h-3.5 w-3.5 text-[#85662D]" />
                          PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(stmt)}
                          className="rounded-md border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete Statement"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Generate Official Fee Statement"
        subtitle="Snapshots current fee ledger, scholarship deductions, and approved payments into a downloadable PDF"
      >
        <form onSubmit={handleGenerate} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Student *</label>
            <select
              required
              value={form.studentId}
              onChange={(e) => {
                const picked = students.find((s) => s.id === e.target.value);
                setForm((p) => ({
                  ...p,
                  studentId: e.target.value,
                  academicYear: picked?.academicYear || p.academicYear,
                }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} ({s.rollNumber} • {s.className}-{s.section})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Academic Year *
            </label>
            <input
              type="text"
              required
              value={form.academicYear}
              onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
              placeholder="2026-2027"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Statement Title (Optional)
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Term 1 Fee Statement 2026-27"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Remarks</label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {saving ? 'Generating...' : 'Issue Statement'}
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
