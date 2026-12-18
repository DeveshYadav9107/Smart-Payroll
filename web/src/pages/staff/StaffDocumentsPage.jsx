import { useCallback, useEffect, useState } from 'react';
import { DownloadSimple, Trash, UploadSimple } from '@phosphor-icons/react';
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
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">My Documents</h1>
        <p className="text-xs text-[#64748B]">
          Upload and access personal documents stored in S3/R2 cloud storage (PDF/JPG/PNG, max 5 MB)
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857]">
          {notice}
        </div>
      )}

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="prestige-card grid gap-3 rounded-xl p-5 sm:grid-cols-4"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-[#334155]">
            Document Title *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. PAN Card"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-[#E6E8EC] px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#334155]">
            Document Type *
          </label>
          <select
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
            className="w-full rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs focus:border-[#C89B3C] focus:outline-none"
          >
            {DOC_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#334155]">
            File (PDF/JPG/PNG) *
          </label>
          <input
            id="staff-doc-file-input"
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full rounded-lg border border-[#E6E8EC] bg-white px-2 py-1.5 text-xs"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
          >
            <UploadSimple className="h-3.5 w-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          </button>
        </div>
      </form>

      {/* Documents List */}
      <div className="prestige-card overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FAF9F6] text-[#0A2240]">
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
                  <tr key={doc.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-semibold text-[#0A2240]">{doc.title}</td>
                    <td className="px-4 py-3 text-[#334155]">{doc.documentType}</td>
                    <td className="px-4 py-3 text-[#64748B]">{doc.originalFileName}</td>
                    <td className="font-tabular px-4 py-3 text-[#64748B]">{formatBytes(doc.fileSize)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownload(doc)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E6E8EC] px-2.5 py-1 text-[11px] font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                        >
                          <DownloadSimple className="h-3.5 w-3.5" /> View / Download
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(doc);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] px-2.5 py-1 text-[11px] font-medium text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                        >
                          <Trash className="h-3.5 w-3.5" /> Delete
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
