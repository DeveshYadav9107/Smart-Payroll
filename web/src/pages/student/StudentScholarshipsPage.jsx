import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle, Trophy } from '@phosphor-icons/react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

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
  return Number(v || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function statusTone(status) {
  if (status === 'AWARDED') return 'success';
  if (status === 'APPLIED' || status === 'TEST_COMPLETED') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function StudentScholarshipsPage() {
  const [schemes, setSchemes] = useState([]);
  const [myScholarships, setMyScholarships] = useState([]);
  const [totalSaved, setTotalSaved] = useState(0);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState('');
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
    } catch (err) {
      setError(extractApiError(err, 'Failed to load scholarships.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApply = async (schemeId) => {
    setApplyingId(schemeId);
    setError('');
    setNotice('');
    try {
      const res = await studentApi.applyScholarship(schemeId);
      setNotice(res.message || 'Scholarship application submitted.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Unable to apply for scholarship.'));
    } finally {
      setApplyingId('');
    }
  };

  const awardedCount = myScholarships.filter((s) => s.applicationStatus === 'AWARDED').length;
  const appliedMap = new Map(myScholarships.map((m) => [m.schemeId, m]));

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">Scholarships &amp; Fee Concessions</h1>
        <p className="text-xs text-[#64748B]">
          Apply for institutional scholarship tests and track awarded fee concessions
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
          <p className="text-xs text-[#64748B]">Total Scholarship Savings Deducted</p>
          <p className="font-tabular mt-2 text-2xl font-bold text-[#047857]">₹{money(totalSaved)}</p>
        </div>
      </div>

      {/* My Scholarships Table */}
      <div className="space-y-3">
        <h2 className="font-heading text-sm font-bold text-[#0A2240]">My Scholarship Applications &amp; Awards</h2>
        <div className="prestige-card overflow-hidden rounded-xl">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
              <thead className="bg-[#FAF9F6] text-[#0A2240]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Scheme Name</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Test Score</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Concession</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                      Loading applications...
                    </td>
                  </tr>
                ) : myScholarships.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                      No scholarship applications or awards yet.
                    </td>
                  </tr>
                ) : (
                  myScholarships.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B2545]">{item.scheme?.title}</p>
                        <p className="font-mono text-[11px] text-slate-500">{item.scheme?.code}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={item.applicationStatus}
                          tone={statusTone(item.applicationStatus)}
                        />
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {item.testScore !== null && item.testScore !== undefined
                          ? `${item.testScore}${item.maxScore ? ` / ${item.maxScore}` : ''}`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">
                        {item.applicationStatus === 'AWARDED' && Number(item.discountValue) > 0
                          ? item.discountType === 'PERCENTAGE'
                            ? `${item.discountValue}% Off`
                            : `₹${money(item.discountValue)} Off`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{item.remarks || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Available Schemes */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#0B2545]">Available Scholarship Tests &amp; Schemes</h2>
        {schemes.length === 0 ? (
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
            No active scholarship schemes at the moment.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {schemes.map((scheme) => {
              const existing = appliedMap.get(scheme.id);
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
                      <StatusBadge
                        label={
                          scheme.discountType === 'PERCENTAGE'
                            ? `Up to ${scheme.maxDiscountValue}% Off`
                            : `Up to ₹${money(scheme.maxDiscountValue)} Off`
                        }
                        tone="gold"
                      />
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
                    {existing ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                        <CheckCircle className="h-4 w-4" weight="fill" />
                        Status: {existing.applicationStatus}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={applyingId === scheme.id}
                        onClick={() => handleApply(scheme.id)}
                        className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
                      >
                        {applyingId === scheme.id ? 'Applying...' : 'Apply Now'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
