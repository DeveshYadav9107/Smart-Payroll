import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle, Prohibit, Trophy } from '@phosphor-icons/react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ScholarshipApplyModal } from '../../components/ScholarshipApplyModal.jsx';
import { ScholarshipCancelModal } from '../../components/ScholarshipCancelModal.jsx';

function formatDate(v) {
  if (!v) return 'Open';
  return new Date(v).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function money(v) {
  return Number(v || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function statusTone(status) {
  if (status === 'AWARDED') return 'success';
  if (status === 'APPLIED' || status === 'TEST_COMPLETED') return 'warning';
  if (status === 'REJECTED' || status === 'CANCELLED') return 'danger';
  return 'neutral';
}

function feeStatusMeta(status) {
  if (status === 'PAID') return { label: 'Fee Paid', tone: 'success' };
  if (status === 'PENDING_ONLINE') return { label: 'Online Verifying', tone: 'warning' };
  if (status === 'PENDING_OFFLINE') return { label: 'Counter Due', tone: 'warning' };
  if (status === 'REJECTED') return { label: 'Fee Rejected', tone: 'danger' };
  return { label: 'Free', tone: 'neutral' };
}

export function StudentScholarshipsPage() {
  const [schemes, setSchemes] = useState([]);
  const [myScholarships, setMyScholarships] = useState([]);
  const [totalSaved, setTotalSaved] = useState(0);
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applyTarget, setApplyTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.getScholarships();
      setSchemes(res.data?.schemes || []);
      setMyScholarships(res.data?.myScholarships || []);
      setTotalSaved(res.data?.totalScholarshipSaved || 0);
      setPaymentConfig(res.data?.paymentConfig || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load scholarships.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const awardedCount = myScholarships.filter((s) => s.applicationStatus === 'AWARDED').length;
  const appliedMap = new Map(myScholarships.map((m) => [m.schemeId, m]));

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">
          Scholarships &amp; Fee Concessions
        </h1>
        <p className="text-xs text-[#64748B]">
          Apply for institutional scholarship tests, submit application fees, and track awarded
          concessions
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

      {/* Top Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="prestige-card rounded-xl border-l-4 border-l-[#0A2240] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#64748B]">Active Awarded Scholarships</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
              <Trophy className="h-4 w-4" weight="duotone" />
            </span>
          </div>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#0A2240]">{awardedCount}</p>
        </div>

        <div className="prestige-card rounded-xl border-l-4 border-l-[#047857] p-4">
          <p className="text-xs text-[#647857]">Total Scholarship Savings Deducted</p>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#047857]">₹{money(totalSaved)}</p>
        </div>
      </div>

      {/* My Scholarships Table */}
      <div className="space-y-3">
        <h2 className="font-heading text-sm font-bold text-[#0A2240]">
          My Scholarship Applications &amp; Awards
        </h2>
        <div className="prestige-card overflow-hidden rounded-xl">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
              <thead className="bg-[#FAF9F6] text-[#0A2240]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Scheme Name</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Application</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Form Fee</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Score</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Concession</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Remarks</th>
                  <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                      Loading applications...
                    </td>
                  </tr>
                ) : myScholarships.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                      No scholarship applications or awards yet.
                    </td>
                  </tr>
                ) : (
                  myScholarships.map((item) => {
                    const feeMeta = feeStatusMeta(item.feePaymentStatus);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0B2545]">{item.scheme?.title}</p>
                          <p className="font-tabular text-[11px] text-slate-500">{item.scheme?.code}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge
                              label={item.applicationStatus}
                              tone={statusTone(item.applicationStatus)}
                            />
                            {item.cancellationRequested && (
                              <StatusBadge label="Cancellation Requested" tone="warning" />
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge label={feeMeta.label} tone={feeMeta.tone} />
                            {Number(item.scheme?.applicationFee || 0) > 0 && (
                              <span className="font-tabular text-[10px] text-[#64748B]">
                                ₹{money(item.scheme.applicationFee)}{' '}
                                {item.feePaymentMode ? `• ${item.feePaymentMode}` : ''}
                              </span>
                            )}
                            {item.feeProofUrl && (
                              <a
                                href={item.feeProofUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] font-semibold text-[#0A2240] underline"
                              >
                                View Proof
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="font-tabular px-4 py-3 text-slate-700">
                          {item.testScore !== null && item.testScore !== undefined
                            ? `${item.testScore}${item.maxScore ? ` / ${item.maxScore}` : ''}`
                            : '—'}
                        </td>
                        <td className="font-tabular px-4 py-3 font-semibold text-emerald-700">
                          {item.applicationStatus === 'AWARDED' && Number(item.discountValue) > 0
                            ? item.discountType === 'PERCENTAGE'
                              ? `${item.discountValue}% Off`
                              : `₹${money(item.discountValue)} Off`
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{item.remarks || '—'}</td>
                        <td className="px-4 py-3 text-right">
                          {item.applicationStatus === 'APPLIED' && !item.cancellationRequested ? (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(item)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
                            >
                              <Prohibit className="h-3.5 w-3.5" />
                              <span>Request Cancellation</span>
                            </button>
                          ) : item.cancellationRequested ? (
                            <span className="text-[11px] font-medium text-[#B45309]">
                              Pending Review
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Available Schemes */}
      <div className="space-y-3">
        <h2 className="font-heading text-sm font-bold text-[#0A2240]">
          Available Scholarship Tests &amp; Schemes
        </h2>
        {schemes.length === 0 ? (
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
            No active scholarship schemes at the moment.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {schemes.map((scheme) => {
              const existing = appliedMap.get(scheme.id);
              const isBlocked = existing && existing.applicationStatus !== 'CANCELLED';
              const appFee = Number(scheme.applicationFee || 0);
              return (
                <div
                  key={scheme.id}
                  className="prestige-card flex flex-col justify-between rounded-xl border-l-4 border-l-[#C89B3C] p-5"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-tabular rounded border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-0.5 text-[11px] font-bold text-[#8C6A22]">
                        {scheme.code}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge
                          label={appFee > 0 ? `Fee: ₹${money(appFee)}` : 'Free Application'}
                          tone={appFee > 0 ? 'warning' : 'success'}
                        />
                        <StatusBadge
                          label={
                            scheme.discountType === 'PERCENTAGE'
                              ? `Up to ${scheme.maxDiscountValue}% Off`
                              : `Up to ₹${money(scheme.maxDiscountValue)} Off`
                          }
                          tone="gold"
                        />
                      </div>
                    </div>
                    <h3 className="font-heading text-sm font-bold text-[#0A2240]">{scheme.title}</h3>
                    {scheme.description && (
                      <p className="text-xs leading-relaxed text-[#334155]">{scheme.description}</p>
                    )}
                    <div className="space-y-1 pt-1 text-[11px] text-[#64748B]">
                      <p className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#C89B3C]" />
                        <span>
                          Test Date: <strong className="font-tabular">{formatDate(scheme.testDate)}</strong> • Deadline:{' '}
                          <strong className="font-tabular">{formatDate(scheme.registrationDeadline)}</strong>
                        </span>
                      </p>
                      <p>
                        Applicable Category: <strong>{scheme.applicableFeeCategory}</strong>
                      </p>
                      {scheme.eligibilityCriteria && (
                        <p>Eligibility: {scheme.eligibilityCriteria}</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex justify-end border-t border-[#F1F3F6] pt-3">
                    {isBlocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                        <CheckCircle className="h-4 w-4" weight="fill" />
                        Status: {existing.applicationStatus}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setApplyTarget(scheme)}
                        className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
                      >
                        {existing?.applicationStatus === 'CANCELLED' ? 'Re-Apply Now' : 'Apply Now'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ScholarshipApplyModal
        isOpen={Boolean(applyTarget)}
        onClose={() => setApplyTarget(null)}
        scheme={applyTarget}
        paymentConfig={paymentConfig}
        onSuccess={(res) => {
          setNotice(res.message || 'Scholarship application submitted.');
          loadData();
        }}
      />

      <ScholarshipCancelModal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        application={cancelTarget}
        onSuccess={(res) => {
          setNotice(res.message || 'Cancellation request submitted to administration.');
          loadData();
        }}
      />
    </section>
  );
}
