import { useCallback, useEffect, useState } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { staffApi } from '../../api/staffApi.js';
import { extractApiError } from '../../api/authApi.js';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';

const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const MAX_BYTES = 5 * 1024 * 1024;
const DOC_TYPES = ['ID_PROOF', 'DEGREE', 'EXPERIENCE', 'PAN_CARD', 'BANK_PROOF', 'OTHER'];

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function StaffDocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState('ID_PROOF');
  const [file, setFile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.listDocuments();
      setDocuments(res.data?.documents || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load documents.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!file) {
      setError('Please select a PDF, JPG, or PNG file.');
      return;
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      setError('Unsupported file format. Allowed: PDF, JPEG, PNG.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('File size must not exceed 5 MB.');
      return;
    }

    setUploading(true);
    try {
      await staffApi.uploadDocument({ title, documentType, file });
      setTitle('');
      setFile(null);
      const inputEl = document.getElementById('staff-doc-file-input');
      if (inputEl) inputEl.value = '';
      setNotice('Document uploaded securely to cloud storage.');
      await loadDocuments();
    } catch (err) {
      setError(extractApiError(err, 'Document upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc) => {
    setError('');
    try {
      const res = await staffApi.getDocumentDownloadUrl(doc.id);
      const url = res.data?.url;
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to generate download URL.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await staffApi.deleteDocument(deleteTarget.id);
      setDeleteTarget(null);
      setNotice('Document deleted.');
      await loadDocuments();
    } catch (err) {
      setDeleteError(extractApiError(err, 'Failed to delete document.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">My Documents</h1>
        <p className="text-xs text-slate-500">
          Upload and access personal documents stored in S3/R2 cloud storage (PDF/JPG/PNG, max 5 MB)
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

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="grid gap-3 rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-xs sm:grid-cols-4"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Document Title *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. PAN Card"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Document Type *
          </label>
          <select
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            {DOC_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            File (PDF/JPG/PNG) *
          </label>
          <input
            id="staff-doc-file-input"
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          </button>
        </div>
      </form>

      {/* Documents List */}
      <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-[#FAF6EC] text-[#0B2545]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Title</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">File Name</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Size</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Loading documents...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No documents uploaded yet.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">{doc.title}</td>
                    <td className="px-4 py-3 text-slate-700">{doc.documentType}</td>
                    <td className="px-4 py-3 text-slate-600">{doc.originalFileName}</td>
                    <td className="px-4 py-3 text-slate-600">{formatBytes(doc.fileSize)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownload(doc)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E9F2] px-2.5 py-1 text-[11px] font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
                        >
                          <Download className="h-3 w-3" /> View / Download
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(doc);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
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

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Document"
        message={`Delete '${deleteTarget?.title}' from cloud storage?`}
        loading={deleting}
        error={deleteError}
      />
    </section>
  );
}
