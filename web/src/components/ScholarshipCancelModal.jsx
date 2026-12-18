import { useEffect, useState } from 'react';
import { studentApi } from '../api/studentApi.js';
import { extractApiError } from '../api/authApi.js';
import { ModalShell } from './ModalShell.jsx';

export function ScholarshipCancelModal({ isOpen, onClose, application, onSuccess }) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setReason('');
    setError('');
  }, [isOpen, application?.id]);

  if (!application) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (reason.trim().length < 3) {
      setError('Please enter a brief cancellation reason (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await studentApi.requestScholarshipCancellation(application.id, {
        reason: reason.trim(),
      });
      onSuccess?.(res);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit cancellation request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Request Scholarship Cancellation"
      subtitle={application.scheme?.title}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
          Cancellation requests are reviewed by School Administration before finalizing. Any paid
          application fee adjustment will be handled per school policy.
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
            Reason for Cancellation *
          </label>
          <textarea
            rows={3}
            required
            minLength={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why you want to withdraw this application..."
            className="w-full rounded-xl border border-[#E6E8EC] px-3 py-2 text-xs text-[#0A2240] focus:border-[#C89B3C] focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-[#F1F3F6] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#334155] transition-colors hover:bg-[#FAF9F6]"
          >
            Back
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#991B1B] disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Request Cancellation'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
