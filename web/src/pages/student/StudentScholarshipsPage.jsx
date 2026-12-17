import { useCallback, useEffect, useState } from 'react';
import { Award, CalendarDays, CheckCircle2 } from 'lucide-react';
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
        <h1 className="text-lg font-bold text-[#0B2545]">Scholarships &amp; Fee Concessions</h1>
        <p className="text-xs text-slate-500">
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
        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#0B2545] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">Active Awarded Scholarships</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0B2545]">{awardedCount}</p>
        </div>

        <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-emerald-600 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total Scholarship Savings Deducted</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">₹{money(totalSaved)}</p>
        </div>
      </div>

      {/* My Scholarships Table */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#0B2545]">My Scholarship Applications &amp; Awards</h2>
        <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-[#FAF6EC] text-[#0B2545]">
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
                  className="flex flex-col justify-between rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-5 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded bg-[#FAF6EC] px-2 py-0.5 font-mono text-[11px] font-bold text-[#85662D] border border-[#C5A059]/40">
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
                    <h3 className="text-sm font-bold text-[#0B2545]">{scheme.title}</h3>
                    {scheme.description && (
                      <p className="text-xs leading-relaxed text-slate-600">{scheme.description}</p>
                    )}
                    <div className="space-y-1 pt-1 text-[11px] text-slate-500">
                      <p className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5 text-[#C5A059]" />
                        <span>
                          Test Date: <strong>{formatDate(scheme.testDate)}</strong> • Deadline:{' '}
                          <strong>{formatDate(scheme.registrationDeadline)}</strong>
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

                  <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                    {existing ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Status: {existing.applicationStatus}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={applyingId === scheme.id}
                        onClick={() => handleApply(scheme.id)}
                        className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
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
