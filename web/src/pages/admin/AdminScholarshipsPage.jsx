import { useCallback, useEffect, useState } from 'react';
import {
  ArrowSquareOut,
  Check,
  CheckCircle,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Prohibit,
  Sparkle,
  Trash,
  Trophy,
  Users,
  X,
} from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { extractApiError } from '../../api/authApi.js';
import { ModalShell } from '../../components/ModalShell.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function toInputDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function statusTone(status) {
  if (status === 'AWARDED') return 'success';
  if (status === 'TEST_COMPLETED') return 'navy';
  if (status === 'APPLIED') return 'gold';
  if (status === 'REJECTED' || status === 'CANCELLED') return 'danger';
  return 'neutral';
}

function feeStatusMeta(status) {
  if (status === 'PAID') return { label: 'Paid', tone: 'success' };
  if (status === 'PENDING_ONLINE') return { label: 'Pending Online', tone: 'warning' };
  if (status === 'PENDING_OFFLINE') return { label: 'Pending Offline', tone: 'warning' };
  if (status === 'REJECTED') return { label: 'Fee Rejected', tone: 'danger' };
  return { label: 'Free', tone: 'neutral' };
}

const emptySchemeForm = {
  title: '',
  code: '',
  description: '',
  testDate: '',
  registrationDeadline: '',
  discountType: 'PERCENTAGE',
  maxDiscountValue: '25',
  applicationFee: '0',
  eligibilityCriteria: '',
  applicableFeeCategory: 'ALL',
  isActive: true,
};

export function AdminScholarshipsPage({ embedded = false } = {}) {
  const [activeTab, setActiveTab] = useState('schemes'); // 'schemes' | 'awards'

  const [schemes, setSchemes] = useState([]);
  const [loadingSchemes, setLoadingSchemes] = useState(true);
  const [awards, setAwards] = useState([]);
  const [loadingAwards, setLoadingAwards] = useState(true);
  const [students, setStudents] = useState([]);

  const [schemeFilter, setSchemeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feeStatusFilter, setFeeStatusFilter] = useState('');
  const [cancellationOnly, setCancellationOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [actingId, setActingId] = useState('');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Scheme Modal
  const [schemeModalOpen, setSchemeModalOpen] = useState(false);
  const [editingScheme, setEditingScheme] = useState(null);
  const [schemeForm, setSchemeForm] = useState(emptySchemeForm);
  const [savingScheme, setSavingScheme] = useState(false);
  const [schemeFormError, setSchemeFormError] = useState('');

  // Direct Award Modal
  const [directModalOpen, setDirectModalOpen] = useState(false);
  const [directForm, setDirectForm] = useState({
    studentId: '',
    schemeId: '',
    discountType: 'PERCENTAGE',
    discountValue: '25',
    testScore: '',
    maxScore: '100',
    remarks: '',
  });
  const [savingDirect, setSavingDirect] = useState(false);
  const [directError, setDirectError] = useState('');

  // Review Award Modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    applicationStatus: 'AWARDED',
    testScore: '',
    maxScore: '100',
    discountType: 'PERCENTAGE',
    discountValue: '0',
    remarks: '',
  });
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const loadSchemes = useCallback(async () => {
    setLoadingSchemes(true);
    setError('');
    try {
      const res = await adminApi.listScholarshipSchemes();
      setSchemes(res.data?.schemes || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load scholarship schemes.'));
    } finally {
      setLoadingSchemes(false);
    }
  }, []);

  const loadAwards = useCallback(async () => {
    setLoadingAwards(true);
    setError('');
    try {
      const res = await adminApi.listScholarshipAwards({
        ...(schemeFilter ? { schemeId: schemeFilter } : {}),
        ...(statusFilter ? { applicationStatus: statusFilter } : {}),
        ...(feeStatusFilter ? { feePaymentStatus: feeStatusFilter } : {}),
        ...(cancellationOnly ? { cancellationRequested: 'true' } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setAwards(res.data?.awards || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load student scholarship awards.'));
    } finally {
      setLoadingAwards(false);
    }
  }, [schemeFilter, statusFilter, feeStatusFilter, cancellationOnly, search]);

  const loadStudentsList = useCallback(async () => {
    try {
      const res = await adminApi.listStudents({ page: 1, limit: 100, isActive: 'true' });
      setStudents(res.data?.students || []);
    } catch {
      // Non-fatal until award modal opens
    }
  }, []);

  useEffect(() => {
    loadSchemes();
    loadStudentsList();
  }, [loadSchemes, loadStudentsList]);

  useEffect(() => {
    loadAwards();
  }, [loadAwards]);

  // Scheme CRUD
  const openCreateScheme = () => {
    setEditingScheme(null);
    setSchemeForm(emptySchemeForm);
    setSchemeFormError('');
    setSchemeModalOpen(true);
  };

  const openEditScheme = (scheme) => {
    setEditingScheme(scheme);
    setSchemeForm({
      title: scheme.title || '',
      code: scheme.code || '',
      description: scheme.description || '',
      testDate: toInputDate(scheme.testDate),
      registrationDeadline: toInputDate(scheme.registrationDeadline),
      discountType: scheme.discountType || 'PERCENTAGE',
      maxDiscountValue: String(scheme.maxDiscountValue ?? ''),
      applicationFee: String(scheme.applicationFee ?? 0),
      eligibilityCriteria: scheme.eligibilityCriteria || '',
      applicableFeeCategory: scheme.applicableFeeCategory || 'ALL',
      isActive: Boolean(scheme.isActive),
    });
    setSchemeFormError('');
    setSchemeModalOpen(true);
  };

  const handleSaveScheme = async (e) => {
    e.preventDefault();
    setSavingScheme(true);
    setSchemeFormError('');
    try {
      const payload = {
        title: schemeForm.title.trim(),
        code: schemeForm.code.trim(),
        description: schemeForm.description.trim() || null,
        testDate: schemeForm.testDate || null,
        registrationDeadline: schemeForm.registrationDeadline || null,
        discountType: schemeForm.discountType,
        maxDiscountValue: Number(schemeForm.maxDiscountValue),
        applicationFee: Number(schemeForm.applicationFee || 0),
        eligibilityCriteria: schemeForm.eligibilityCriteria.trim() || null,
        applicableFeeCategory: schemeForm.applicableFeeCategory,
        isActive: Boolean(schemeForm.isActive),
      };
      if (editingScheme) {
        const res = await adminApi.updateScholarshipScheme(editingScheme.id, payload);
        setNotice(res.message || 'Scholarship scheme updated.');
      } else {
        const res = await adminApi.createScholarshipScheme(payload);
        setNotice(res.message || 'Scholarship scheme created.');
      }
      setSchemeModalOpen(false);
      await loadSchemes();
    } catch (err) {
      setSchemeFormError(extractApiError(err, 'Failed to save scholarship scheme.'));
    } finally {
      setSavingScheme(false);
    }
  };

  const handleDeleteScheme = async (scheme) => {
    if (!window.confirm(`Delete scholarship scheme "${scheme.title}"?`)) return;
    setError('');
    try {
      const res = await adminApi.deleteScholarshipScheme(scheme.id);
      setNotice(res.message || 'Scholarship scheme deleted.');
      await loadSchemes();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete scholarship scheme.'));
    }
  };

  // Direct Award handlers
  const openDirectAward = () => {
    const firstScheme = schemes[0];
    setDirectForm({
      studentId: students[0]?.id || '',
      schemeId: firstScheme?.id || '',
      discountType: firstScheme?.discountType || 'PERCENTAGE',
      discountValue: firstScheme ? String(firstScheme.maxDiscountValue) : '25',
      testScore: '',
      maxScore: '100',
      remarks: '',
    });
    setDirectError('');
    setDirectModalOpen(true);
  };

  const handleSchemeSelectForDirect = (schemeId) => {
    const picked = schemes.find((s) => s.id === schemeId);
    setDirectForm((prev) => ({
      ...prev,
      schemeId,
      ...(picked
        ? {
            discountType: picked.discountType,
            discountValue: String(picked.maxDiscountValue),
          }
        : {}),
    }));
  };

  const handleSaveDirectAward = async (e) => {
    e.preventDefault();
    setSavingDirect(true);
    setDirectError('');
    try {
      const res = await adminApi.awardScholarshipDirect({
        studentId: directForm.studentId,
        schemeId: directForm.schemeId,
        discountType: directForm.discountType,
        discountValue: Number(directForm.discountValue),
        testScore: directForm.testScore === '' ? null : Number(directForm.testScore),
        maxScore: directForm.maxScore === '' ? null : Number(directForm.maxScore),
        remarks: directForm.remarks.trim() || null,
      });
      const recalc = res.data?.recalculatedFeesCount ?? 0;
      setDirectModalOpen(false);
      setNotice(
        `${res.message || 'Scholarship awarded.'} (${recalc} unpaid fee record(s) recalculated.)`
      );
      setActiveTab('awards');
      await Promise.all([loadAwards(), loadSchemes()]);
    } catch (err) {
      setDirectError(extractApiError(err, 'Failed to award scholarship.'));
    } finally {
      setSavingDirect(false);
    }
  };

  // Review Award handlers
  const openReviewModal = (award) => {
    setReviewTarget(award);
    setReviewForm({
      applicationStatus: award.applicationStatus === 'APPLIED' ? 'AWARDED' : award.applicationStatus,
      testScore:
        award.testScore !== null && award.testScore !== undefined ? String(award.testScore) : '',
      maxScore:
        award.maxScore !== null && award.maxScore !== undefined ? String(award.maxScore) : '100',
      discountType: award.discountType || award.scheme?.discountType || 'PERCENTAGE',
      discountValue: String(
        award.discountValue && Number(award.discountValue) > 0
          ? award.discountValue
          : award.scheme?.maxDiscountValue ?? 0
      ),
      remarks: award.remarks || '',
    });
    setReviewError('');
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSavingReview(true);
    setReviewError('');
    try {
      const res = await adminApi.reviewScholarshipAward(reviewTarget.id, {
        applicationStatus: reviewForm.applicationStatus,
        testScore: reviewForm.testScore === '' ? null : Number(reviewForm.testScore),
        maxScore: reviewForm.maxScore === '' ? null : Number(reviewForm.maxScore),
        discountType: reviewForm.discountType,
        discountValue: Number(reviewForm.discountValue || 0),
        remarks: reviewForm.remarks.trim() || null,
      });
      const recalc = res.data?.recalculatedFeesCount ?? 0;
      setReviewTarget(null);
      setNotice(
        `${res.message || 'Scholarship status updated.'} (${recalc} fee record(s) recalculated.)`
      );
      await Promise.all([loadAwards(), loadSchemes()]);
    } catch (err) {
      setReviewError(extractApiError(err, 'Failed to update scholarship award.'));
    } finally {
      setSavingReview(false);
    }
  };

  const handleVerifyApplicationFee = async (award, { status, mode }) => {
    setActingId(award.id);
    setError('');
    setNotice('');
    try {
      const res = await adminApi.verifyScholarshipFee(award.id, {
        status,
        ...(mode ? { mode } : {}),
      });
      setNotice(res.message || `Application fee marked ${status}.`);
      await Promise.all([loadAwards(), loadSchemes()]);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update application fee status.'));
    } finally {
      setActingId('');
    }
  };

  const handleReviewCancellation = async (award, action) => {
    const label = action === 'APPROVE' ? 'approve cancellation for' : 'reject cancellation request for';
    const studentName = `${award.student?.firstName || ''} ${award.student?.lastName || ''}`.trim();
    if (!window.confirm(`Are you sure you want to ${label} ${studentName}?`)) return;

    setActingId(award.id);
    setError('');
    setNotice('');
    try {
      const res = await adminApi.reviewScholarshipCancellation(award.id, {
        action,
      });
      setNotice(res.message || 'Cancellation request updated.');
      await Promise.all([loadAwards(), loadSchemes()]);
    } catch (err) {
      setError(extractApiError(err, 'Failed to process cancellation request.'));
    } finally {
      setActingId('');
    }
  };

  return (
    <section className="space-y-6">
      <div className={`flex flex-wrap items-center gap-3 ${embedded ? 'justify-end' : 'justify-between'}`}>
        {!embedded && (
          <div>
            <h1 className="text-lg font-bold text-[#0B2545]">
              Scholarship Tests &amp; Fee Concessions
            </h1>
            <p className="text-xs text-slate-500">
              Manage merit scholarship tests, review applications, and automatically deduct awarded
              concessions from student fees
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl border border-[#E5E9F2] bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('schemes')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'schemes'
                  ? 'bg-[#0B2545] text-[#E3C68A]'
                  : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
              }`}
            >
              Scholarship Schemes ({schemes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('awards')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'awards'
                  ? 'bg-[#0B2545] text-[#E3C68A]'
                  : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
              }`}
            >
              Student Awards &amp; Applications ({awards.length})
            </button>
          </div>

          <button
            type="button"
            onClick={openDirectAward}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-3.5 py-2 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
          >
            <Sparkle className="h-4 w-4 text-[#8C6A22]" weight="duotone" />
            Award Student
          </button>

          <button
            type="button"
            onClick={openCreateScheme}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
          >
            <Plus className="h-4 w-4 text-[#E8CA7A]" />
            Add Scheme
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm text-[#047857]">
          <span className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 shrink-0" weight="fill" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {activeTab === 'schemes' ? (
        <div className="prestige-card overflow-hidden rounded-xl">
          <div className="flex items-center gap-2 border-b border-[#E6E8EC] bg-[#FAF9F6] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A2240]">
            <Trophy className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
            Configured Scholarship Schemes &amp; Entrance Tests
          </div>

          {loadingSchemes ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading scholarship schemes...
            </div>
          ) : schemes.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No scholarship schemes configured yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E5E9F2] text-sm">
                <thead className="bg-[#FAF6EC] text-left text-xs font-semibold uppercase tracking-wider text-[#0B2545]">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Scheme / Test Title</th>
                    <th className="px-4 py-3">Max Concession</th>
                    <th className="px-4 py-3">Form Fee</th>
                    <th className="px-4 py-3">Applies To</th>
                    <th className="px-4 py-3">Test Date</th>
                    <th className="px-4 py-3">Applicants</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E9F2]">
                  {schemes.map((scheme) => (
                    <tr key={scheme.id} className="hover:bg-[#FAF6EC]/40">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#85662D]">
                        {scheme.code}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0B2545]">{scheme.title}</div>
                        {scheme.description && (
                          <div className="max-w-xs truncate text-xs text-slate-500">
                            {scheme.description}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#0B2545]">
                        {scheme.discountType === 'PERCENTAGE'
                          ? `${scheme.maxDiscountValue}% Off`
                          : `${formatInr(scheme.maxDiscountValue)} Off`}
                      </td>
                      <td className="font-tabular px-4 py-3 text-xs font-semibold text-[#0A2240]">
                        {Number(scheme.applicationFee || 0) > 0
                          ? formatInr(scheme.applicationFee)
                          : 'Free'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={scheme.applicableFeeCategory} tone="navy" />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{formatDate(scheme.testDate)}</div>
                        {scheme.registrationDeadline && (
                          <div className="text-[11px] text-slate-400">
                            Reg. ends {formatDate(scheme.registrationDeadline)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-tabular inline-flex items-center gap-1 rounded-full border border-[#E6D5A9] bg-[#FBF6EA] px-2.5 py-0.5 text-xs font-bold text-[#8C6A22]">
                            {scheme.totalApplicants ?? scheme._count?.awards ?? 0}
                          </span>
                          {Number(scheme.cancellationRequestsCount || 0) > 0 && (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              {scheme.cancellationRequestsCount} Cancel Req
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSchemeFilter(scheme.id);
                              setActiveTab('awards');
                            }}
                            className="inline-flex items-center gap-1 rounded border border-[#E6E8EC] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
                          >
                            <Users className="h-3 w-3 text-[#8C6A22]" />
                            <span>View Applicants</span>
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={scheme.isActive ? 'ACTIVE' : 'INACTIVE'}
                          tone={scheme.isActive ? 'success' : 'neutral'}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditScheme(scheme)}
                            className="rounded border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:bg-[#FBF6EA]"
                            title="Edit Scheme"
                          >
                            <PencilSimple className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteScheme(scheme)}
                            className="rounded border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                            title="Delete Scheme"
                          >
                            <Trash className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5E9F2] bg-white p-4 shadow-xs">
            <div className="min-w-[200px]">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Scheme
              </label>
              <select
                value={schemeFilter}
                onChange={(e) => setSchemeFilter(e.target.value)}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm text-[#0B2545] focus:border-[#C5A059] focus:outline-none"
              >
                <option value="">All Schemes</option>
                {schemes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[160px]">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm text-[#0B2545] focus:border-[#C5A059] focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="APPLIED">APPLIED</option>
                <option value="TEST_COMPLETED">TEST_COMPLETED</option>
                <option value="AWARDED">AWARDED</option>
                <option value="REJECTED">REJECTED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div className="min-w-[165px]">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Form Fee Status
              </label>
              <select
                value={feeStatusFilter}
                onChange={(e) => setFeeStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm text-[#0B2545] focus:border-[#C5A059] focus:outline-none"
              >
                <option value="">All Fee States</option>
                <option value="PENDING_ONLINE">Pending Online</option>
                <option value="PENDING_OFFLINE">Pending Offline</option>
                <option value="PAID">Paid</option>
                <option value="NOT_REQUIRED">Free</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            <div className="min-w-[210px] flex-1">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Search Student
              </label>
              <div className="relative">
                <MagnifyingGlass className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Student name, code, or roll no..."
                  className="w-full rounded-lg border border-[#E5E9F2] py-2 pl-9 pr-3 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-center gap-2 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-3 py-2 text-xs font-semibold text-[#0A2240]">
              <input
                type="checkbox"
                checked={cancellationOnly}
                onChange={(e) => setCancellationOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#0A2240]"
              />
              <span>Cancellation Requests Only</span>
            </label>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
            {loadingAwards ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Loading student applications &amp; awards...
              </div>
            ) : awards.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No student scholarship records match your filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E5E9F2] text-sm">
                  <thead className="bg-[#FAF6EC] text-left text-xs font-semibold uppercase tracking-wider text-[#0B2545]">
                    <tr>
                      <th className="px-4 py-3">Student Applicant</th>
                      <th className="px-4 py-3">Scheme</th>
                      <th className="px-4 py-3">Form Fee &amp; Verification</th>
                      <th className="px-4 py-3">Score / Award</th>
                      <th className="px-4 py-3">Status &amp; Cancellation</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E9F2]">
                    {awards.map((item) => {
                      const feeMeta = feeStatusMeta(item.feePaymentStatus);
                      const hasPaidFeeConfig = Number(item.scheme?.applicationFee || 0) > 0;
                      return (
                        <tr
                          key={item.id}
                          className={
                            item.cancellationRequested
                              ? 'bg-[#FFFBEB]/65 hover:bg-[#FFFBEB]'
                              : 'hover:bg-[#FAF6EC]/40'
                          }
                        >
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#0B2545]">
                              {item.student?.firstName} {item.student?.lastName}
                            </div>
                            <div className="font-tabular text-[11px] text-slate-600">
                              Roll #{item.student?.rollNumber} • {item.student?.studentCode} •{' '}
                              {item.student?.className}-{item.student?.section}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {item.student?.email}
                              {item.student?.phone ? ` • ${item.student.phone}` : ''}
                            </div>
                            {item.student?.guardianName && (
                              <div className="text-[10px] text-slate-400">
                                Guardian: {item.student.guardianName}
                                {item.student?.guardianPhone ? ` (${item.student.guardianPhone})` : ''}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#0B2545]">{item.scheme?.title}</div>
                            <div className="font-tabular text-xs text-slate-500">
                              {item.scheme?.code} • {item.scheme?.applicableFeeCategory} Fees
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="flex flex-col items-start gap-1">
                              <StatusBadge label={feeMeta.label} tone={feeMeta.tone} />
                              {hasPaidFeeConfig && (
                                <span className="font-tabular text-[11px] text-slate-600">
                                  {formatInr(item.scheme.applicationFee)}
                                  {item.feePaymentMode ? ` • ${item.feePaymentMode}` : ''}
                                </span>
                              )}
                              {item.feeTransactionRef && (
                                <span className="font-tabular text-[10px] text-slate-500">
                                  Ref: {item.feeTransactionRef}
                                </span>
                              )}
                              {item.feeProofUrl && (
                                <a
                                  href={item.feeProofUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8C6A22] underline hover:text-[#0A2240]"
                                >
                                  <ArrowSquareOut className="h-3 w-3" /> View Proof
                                </a>
                              )}
                              {hasPaidFeeConfig &&
                                item.feePaymentStatus !== 'PAID' &&
                                item.applicationStatus !== 'CANCELLED' && (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    <button
                                      type="button"
                                      disabled={actingId === item.id}
                                      onClick={() =>
                                        handleVerifyApplicationFee(item, {
                                          status: 'PAID',
                                          mode: 'ONLINE',
                                        })
                                      }
                                      className="inline-flex items-center gap-0.5 rounded border border-[#A7F3D0] bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#047857] hover:bg-emerald-100"
                                    >
                                      <Check className="h-3 w-3" weight="bold" /> Mark Paid (Online)
                                    </button>
                                    <button
                                      type="button"
                                      disabled={actingId === item.id}
                                      onClick={() =>
                                        handleVerifyApplicationFee(item, {
                                          status: 'PAID',
                                          mode: 'OFFLINE',
                                        })
                                      }
                                      className="inline-flex items-center gap-0.5 rounded border border-[#E6D5A9] bg-[#FBF6EA] px-1.5 py-0.5 text-[10px] font-semibold text-[#8C6A22] hover:bg-amber-100"
                                    >
                                      <Check className="h-3 w-3" weight="bold" /> Mark Paid (Offline)
                                    </button>
                                    {item.feePaymentStatus !== 'REJECTED' && (
                                      <button
                                        type="button"
                                        disabled={actingId === item.id}
                                        onClick={() =>
                                          handleVerifyApplicationFee(item, { status: 'REJECTED' })
                                        }
                                        className="inline-flex items-center gap-0.5 rounded border border-[#FECACA] bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#B91C1C]"
                                      >
                                        <X className="h-3 w-3" weight="bold" /> Reject
                                      </button>
                                    )}
                                  </div>
                                )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="font-tabular text-slate-700">
                              Score:{' '}
                              {item.testScore !== null && item.testScore !== undefined
                                ? `${item.testScore}${item.maxScore ? ` / ${item.maxScore}` : ''}`
                                : '—'}
                            </div>
                            <div className="font-tabular mt-0.5 font-semibold text-[#047857]">
                              {Number(item.discountValue || 0) > 0
                                ? item.discountType === 'PERCENTAGE'
                                  ? `${item.discountValue}% Concession`
                                  : `${formatInr(item.discountValue)} Concession`
                                : 'No Concession Yet'}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col items-start gap-1">
                              <StatusBadge
                                label={item.applicationStatus}
                                tone={statusTone(item.applicationStatus)}
                              />
                              {item.cancellationRequested && (
                                <div className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-[11px] text-amber-900">
                                  <p className="font-bold">Cancellation Requested</p>
                                  {item.cancellationReason && (
                                    <p className="mt-0.5">{item.cancellationReason}</p>
                                  )}
                                  <div className="mt-1.5 flex flex-wrap gap-1">
                                    <button
                                      type="button"
                                      disabled={actingId === item.id}
                                      onClick={() => handleReviewCancellation(item, 'APPROVE')}
                                      className="inline-flex items-center gap-0.5 rounded bg-rose-700 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-800"
                                    >
                                      <Prohibit className="h-3 w-3" /> Approve Cancel
                                    </button>
                                    <button
                                      type="button"
                                      disabled={actingId === item.id}
                                      onClick={() => handleReviewCancellation(item, 'REJECT')}
                                      className="inline-flex items-center gap-0.5 rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                      <X className="h-3 w-3" /> Reject Cancel
                                    </button>
                                  </div>
                                </div>
                              )}
                              {item.remarks && (
                                <span className="max-w-[190px] truncate text-[11px] text-slate-500">
                                  Note: {item.remarks}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openReviewModal(item)}
                              className="rounded-lg border border-[#C5A059] bg-[#FAF6EC] px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-[#F2E6CA]"
                            >
                              Review / Update
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Scheme Create/Edit Modal */}
      <ModalShell
        isOpen={schemeModalOpen}
        onClose={() => setSchemeModalOpen(false)}
        title={
          editingScheme
            ? `Edit Scheme — ${editingScheme.code}`
            : 'Create Scholarship Test / Scheme'
        }
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveScheme} className="space-y-4">
          {schemeFormError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {schemeFormError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Code *</label>
              <input
                type="text"
                required
                value={schemeForm.code}
                onChange={(e) => setSchemeForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="e.g. RMS-MERIT-2027"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Applies to Fee Category *
              </label>
              <select
                value={schemeForm.applicableFeeCategory}
                onChange={(e) =>
                  setSchemeForm((p) => ({ ...p, applicableFeeCategory: e.target.value }))
                }
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                <option value="ALL">ALL Fee Categories</option>
                <option value="TUITION">TUITION Only</option>
                <option value="TRANSPORT">TRANSPORT Only</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Title *</label>
              <input
                type="text"
                required
                value={schemeForm.title}
                onChange={(e) => setSchemeForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. RMS Merit Scholarship Test 2027"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Discount Type *
              </label>
              <select
                value={schemeForm.discountType}
                onChange={(e) => setSchemeForm((p) => ({ ...p, discountType: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                <option value="PERCENTAGE">PERCENTAGE (%)</option>
                <option value="FIXED">FIXED (INR)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Max Concession Value *
              </label>
              <input
                type="number"
                required
                min="0.01"
                max={schemeForm.discountType === 'PERCENTAGE' ? '100' : undefined}
                step="any"
                value={schemeForm.maxDiscountValue}
                onChange={(e) =>
                  setSchemeForm((p) => ({ ...p, maxDiscountValue: e.target.value }))
                }
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Application / Form Fee (INR)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={schemeForm.applicationFee}
                onChange={(e) =>
                  setSchemeForm((p) => ({ ...p, applicationFee: e.target.value }))
                }
                placeholder="0 for Free"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Test Date</label>
              <input
                type="date"
                value={schemeForm.testDate}
                onChange={(e) => setSchemeForm((p) => ({ ...p, testDate: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Registration Deadline
              </label>
              <input
                type="date"
                value={schemeForm.registrationDeadline}
                onChange={(e) =>
                  setSchemeForm((p) => ({ ...p, registrationDeadline: e.target.value }))
                }
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Eligibility Criteria
              </label>
              <input
                type="text"
                value={schemeForm.eligibilityCriteria}
                onChange={(e) =>
                  setSchemeForm((p) => ({ ...p, eligibilityCriteria: e.target.value }))
                }
                placeholder="e.g. 90%+ in Scholarship Test or National Sports Merit"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Description
              </label>
              <textarea
                rows="2"
                value={schemeForm.description}
                onChange={(e) => setSchemeForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-[#0B2545]">
              <input
                type="checkbox"
                checked={schemeForm.isActive}
                onChange={(e) => setSchemeForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="h-4 w-4 accent-[#0B2545]"
              />
              Scheme is active and open for student applications
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E5E9F2] pt-3">
            <button
              type="button"
              onClick={() => setSchemeModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingScheme}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {savingScheme ? 'Saving...' : editingScheme ? 'Save Scheme' : 'Create Scheme'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Direct Award Modal */}
      <ModalShell
        isOpen={directModalOpen}
        onClose={() => setDirectModalOpen(false)}
        title="Award Scholarship to Student"
        subtitle="Automatically deducts the concession from all eligible unpaid fee records"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveDirectAward} className="space-y-4">
          {directError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {directError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Student *</label>
              <select
                required
                value={directForm.studentId}
                onChange={(e) => setDirectForm((p) => ({ ...p, studentId: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                <option value="">Select active student...</option>
                {students.map((stu) => (
                  <option key={stu.id} value={stu.id}>
                    {stu.firstName} {stu.lastName} ({stu.studentCode} • {stu.className}-
                    {stu.section})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Scholarship Scheme *
              </label>
              <select
                required
                value={directForm.schemeId}
                onChange={(e) => handleSchemeSelectForDirect(e.target.value)}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                <option value="">Select scheme...</option>
                {schemes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.title} ({s.applicableFeeCategory})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Concession Type *
              </label>
              <select
                value={directForm.discountType}
                onChange={(e) => setDirectForm((p) => ({ ...p, discountType: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                <option value="PERCENTAGE">PERCENTAGE (%)</option>
                <option value="FIXED">FIXED (INR)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Concession Value *
              </label>
              <input
                type="number"
                required
                min="0.01"
                max={directForm.discountType === 'PERCENTAGE' ? '100' : undefined}
                step="any"
                value={directForm.discountValue}
                onChange={(e) => setDirectForm((p) => ({ ...p, discountValue: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Test Score (Optional)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={directForm.testScore}
                onChange={(e) => setDirectForm((p) => ({ ...p, testScore: e.target.value }))}
                placeholder="e.g. 92"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Max Score (Optional)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={directForm.maxScore}
                onChange={(e) => setDirectForm((p) => ({ ...p, maxScore: e.target.value }))}
                placeholder="100"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Remarks</label>
              <input
                type="text"
                value={directForm.remarks}
                onChange={(e) => setDirectForm((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="e.g. Merit Rank 2 — 25% Tuition Concession"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E5E9F2] pt-3">
            <button
              type="button"
              onClick={() => setDirectModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingDirect}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {savingDirect ? 'Awarding...' : 'Award & Recalculate Fees'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Review Application / Update Award Modal */}
      <ModalShell
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Review Scholarship Application / Award"
        subtitle={
          reviewTarget
            ? `${reviewTarget.student?.firstName} ${reviewTarget.student?.lastName} (${reviewTarget.student?.studentCode}) — ${reviewTarget.scheme?.title}`
            : ''
        }
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveReview} className="space-y-4">
          {reviewError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {reviewError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Application Status *
              </label>
              <select
                value={reviewForm.applicationStatus}
                onChange={(e) =>
                  setReviewForm((p) => ({ ...p, applicationStatus: e.target.value }))
                }
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                <option value="APPLIED">APPLIED</option>
                <option value="TEST_COMPLETED">TEST_COMPLETED</option>
                <option value="AWARDED">AWARDED (Applies Fee Deduction)</option>
                <option value="REJECTED">REJECTED (Removes Deduction)</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Concession Type
              </label>
              <select
                value={reviewForm.discountType}
                onChange={(e) => setReviewForm((p) => ({ ...p, discountType: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              >
                <option value="PERCENTAGE">PERCENTAGE (%)</option>
                <option value="FIXED">FIXED (INR)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Concession Value
              </label>
              <input
                type="number"
                min="0"
                max={reviewForm.discountType === 'PERCENTAGE' ? '100' : undefined}
                step="any"
                value={reviewForm.discountValue}
                onChange={(e) => setReviewForm((p) => ({ ...p, discountValue: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Test Score</label>
              <input
                type="number"
                min="0"
                step="any"
                value={reviewForm.testScore}
                onChange={(e) => setReviewForm((p) => ({ ...p, testScore: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">Max Score</label>
              <input
                type="number"
                min="0"
                step="any"
                value={reviewForm.maxScore}
                onChange={(e) => setReviewForm((p) => ({ ...p, maxScore: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Admin Remarks
              </label>
              <input
                type="text"
                value={reviewForm.remarks}
                onChange={(e) => setReviewForm((p) => ({ ...p, remarks: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E5E9F2] pt-3">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingReview}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {savingReview ? 'Updating...' : 'Save & Recalculate Fees'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
