import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bus,
  CaretDown,
  CaretRight,
  CheckCircle,
  MapPin,
  Phone,
  XCircle,
} from '@phosphor-icons/react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';

function money(v) {
  return Number(v || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function StudentTransportPage() {
  const [routes, setRoutes] = useState([]);
  const [allocation, setAllocation] = useState(null);
  const [expandedRouteIds, setExpandedRouteIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [optInSelection, setOptInSelection] = useState(null); // { route, stop }
  const [billingCycle, setBillingCycle] = useState('MONTHLY');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const [optOutOpen, setOptOutOpen] = useState(false);
  const [optingOut, setOptingOut] = useState(false);
  const [optOutError, setOptOutError] = useState('');

  const loadTransport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.getTransportRoutes();
      const loadedRoutes = res.data?.routes || [];
      setRoutes(loadedRoutes);
      setAllocation(res.data?.allocation || null);
      if (loadedRoutes.length > 0) {
        setExpandedRouteIds((prev) =>
          Object.keys(prev).length > 0 ? prev : { [loadedRoutes[0].id]: true }
        );
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load transport routes.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransport();
  }, [loadTransport]);

  const toggleRoute = (routeId) => {
    setExpandedRouteIds((prev) => ({ ...prev, [routeId]: !prev[routeId] }));
  };

  const openOptInModal = (route, stop) => {
    setOptInSelection({ route, stop });
    setBillingCycle(allocation?.status === 'ACTIVE' ? allocation.billingCycle : 'MONTHLY');
    setModalError('');
  };

  const handleConfirmOptIn = async (e) => {
    e.preventDefault();
    if (!optInSelection) return;
    setModalError('');
    setSubmitting(true);
    setNotice('');
    try {
      const res = await studentApi.optInTransport({
        routeId: optInSelection.route.id,
        stopId: optInSelection.stop.id,
        billingCycle,
      });
      setOptInSelection(null);
      setNotice(
        res.message || 'Transport enrolled and synced with Fee Management.'
      );
      await loadTransport();
    } catch (err) {
      setModalError(extractApiError(err, 'Unable to enroll in selected route/stop.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmOptOut = async () => {
    setOptOutError('');
    setOptingOut(true);
    setNotice('');
    try {
      const res = await studentApi.optOutTransport();
      setOptOutOpen(false);
      setNotice(res.message || 'Transport enrollment cancelled.');
      await loadTransport();
    } catch (err) {
      setOptOutError(extractApiError(err, 'Unable to cancel transport enrollment.'));
    } finally {
      setOptingOut(false);
    }
  };

  const activeAlloc = allocation?.status === 'ACTIVE' ? allocation : null;
  const computedFee = optInSelection
    ? Number(optInSelection.stop.monthlyFee || 0) * (billingCycle === 'QUARTERLY' ? 3 : 1)
    : 0;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-lg font-bold text-[#0A2240]">Facilities &amp; Transport</h1>
        <p className="text-xs text-[#64748B]">
          Select a school bus route and pickup/drop stop; transport fees sync directly with Fee
          Management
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

      {/* Current Transport Status Card */}
      <div className="prestige-card rounded-xl border-l-4 border-l-[#C89B3C] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] text-[#8C6A22]">
              <Bus className="h-5 w-5" weight="duotone" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-sm font-bold text-[#0A2240]">Current Transport Status</h2>
                <StatusBadge
                  label={activeAlloc ? 'Enrolled' : 'Not Enrolled'}
                  tone={activeAlloc ? 'success' : 'neutral'}
                />
              </div>

              {activeAlloc ? (
                <div className="mt-2 grid gap-x-6 gap-y-1 text-xs text-[#334155] sm:grid-cols-2 lg:grid-cols-3">
                  <p>
                    <span className="text-[#64748B]">Route:</span>{' '}
                    <strong className="text-[#0A2240]">
                      {activeAlloc.route?.routeCode} — {activeAlloc.route?.routeName}
                    </strong>
                  </p>
                  <p>
                    <span className="text-[#64748B]">Stop:</span>{' '}
                    <strong className="text-[#0A2240]">{activeAlloc.stop?.stopName}</strong>
                  </p>
                  <p>
                    <span className="text-[#64748B]">Timings:</span>{' '}
                    <strong className="font-tabular">
                      {activeAlloc.stop?.pickupTime} / {activeAlloc.stop?.dropTime}
                    </strong>
                  </p>
                  <p>
                    <span className="text-[#64748B]">Vehicle:</span>{' '}
                    <span className="font-tabular font-medium text-[#0A2240]">
                      {activeAlloc.route?.vehicleNumber || 'TBA'}
                    </span>
                  </p>
                  <p className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-[#C89B3C]" weight="duotone" />
                    <span>
                      Driver: {activeAlloc.route?.driverName || 'TBA'}{' '}
                      <span className="font-tabular">
                        {activeAlloc.route?.driverPhone ? `(${activeAlloc.route.driverPhone})` : ''}
                      </span>
                    </span>
                  </p>
                  <p>
                    <span className="text-[#64748B]">Fee ({activeAlloc.billingCycle}):</span>{' '}
                    <strong className="font-tabular text-[#0A2240]">₹{money(activeAlloc.optedFeeAmount)}</strong>
                  </p>
                </div>
              ) : (
                <p className="mt-1 text-xs text-[#64748B]">
                  You are not enrolled in school bus transport yet. Browse routes below to select a
                  stop.
                </p>
              )}
            </div>
          </div>

          {activeAlloc && (
            <div className="flex flex-wrap gap-2">
              <Link
                to="/student/fees"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
              >
                <span>Go to Pay Fee</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#E8CA7A]" weight="bold" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setOptOutError('');
                  setOptOutOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Cancel Enrollment</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Route Explorer */}
      <div className="space-y-3">
        <h2 className="font-heading text-sm font-bold text-[#0A2240]">Available Routes &amp; Stops</h2>

        {loading ? (
          <div className="prestige-card rounded-xl p-6 text-center text-xs text-[#64748B]">
            Loading school bus routes...
          </div>
        ) : routes.length === 0 ? (
          <div className="prestige-card rounded-xl p-6 text-center text-xs text-[#64748B]">
            No active transport routes configured yet.
          </div>
        ) : (
          <div className="space-y-3">
            {routes.map((route) => {
              const isOpen = Boolean(expandedRouteIds[route.id]);
              return (
                <div
                  key={route.id}
                  className="prestige-card overflow-hidden rounded-xl"
                >
                  <button
                    type="button"
                    onClick={() => toggleRoute(route.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 bg-[#FAF9F6] px-5 py-3.5 text-left transition-colors hover:bg-[#FBF6EA]"
                  >
                    <div className="flex items-center gap-3">
                      {isOpen ? (
                        <CaretDown className="h-4 w-4 text-[#8C6A22]" weight="bold" />
                      ) : (
                        <CaretRight className="h-4 w-4 text-[#8C6A22]" weight="bold" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-tabular rounded bg-[#0A2240] px-2 py-0.5 text-[11px] font-bold text-[#E8CA7A]">
                            {route.routeCode}
                          </span>
                          <span className="font-heading text-sm font-bold text-[#0A2240]">
                            {route.routeName}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {route.campusName} • Vehicle:{' '}
                          <span className="font-tabular">{route.vehicleNumber || 'TBA'}</span> • Driver:{' '}
                          {route.driverName || 'TBA'}
                        </p>
                      </div>
                    </div>
                    <span className="font-tabular text-xs font-medium text-[#8C6A22]">
                      {route.stops?.length || 0} stops
                    </span>
                  </button>

                  {isOpen && (
                    <div className="overflow-x-auto border-t border-[#E6E8EC]">
                      <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
                        <thead className="bg-[#FAF9F6] text-[#0A2240]">
                          <tr>
                            <th className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider">
                              Stop Name
                            </th>
                            <th className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider">
                              Pickup Time
                            </th>
                            <th className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider">
                              Drop Time
                            </th>
                            <th className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider">
                              Monthly Fee
                            </th>
                            <th className="px-4 py-2.5 text-right text-[11px] font-bold uppercase tracking-wider">
                              Action
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F3F6]">
                          {(route.stops || []).map((stop) => {
                            const isCurrentStop = activeAlloc?.stopId === stop.id;
                            return (
                              <tr key={stop.id} className="hover:bg-[#FAF9F6]">
                                <td className="px-4 py-3 font-medium text-[#0A2240]">
                                  <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 text-[#C89B3C]" weight="duotone" />
                                    {stop.stopName}
                                  </span>
                                </td>
                                <td className="font-tabular px-4 py-3 text-[#334155]">{stop.pickupTime}</td>
                                <td className="font-tabular px-4 py-3 text-[#334155]">{stop.dropTime}</td>
                                <td className="font-tabular px-4 py-3 font-semibold text-[#0A2240]">
                                  ₹{money(stop.monthlyFee)}/mo
                                </td>
                                <td className="px-4 py-3 text-right">
                                  {isCurrentStop ? (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857]">
                                      <CheckCircle className="h-3.5 w-3.5" weight="fill" /> Current Stop
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => openOptInModal(route, stop)}
                                      className="rounded-lg bg-[#0A2240] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#13345E]"
                                    >
                                      {activeAlloc ? 'Switch Stop' : 'Enroll'}
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm Opt-In Modal */}
      <ModalShell
        isOpen={Boolean(optInSelection)}
        onClose={() => setOptInSelection(null)}
        title="Confirm Transport Selection"
        subtitle={
          optInSelection
            ? `${optInSelection.route.routeCode} — ${optInSelection.stop.stopName}`
            : ''
        }
      >
        <form onSubmit={handleConfirmOptIn} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {modalError}
            </div>
          )}

          <div className="space-y-1.5 rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] p-3.5 text-xs">
            <p>
              <span className="text-[#64748B]">Route:</span>{' '}
              <strong className="text-[#0A2240]">{optInSelection?.route.routeName}</strong>
            </p>
            <p>
              <span className="text-[#64748B]">Stop:</span>{' '}
              <strong className="text-[#0A2240]">{optInSelection?.stop.stopName}</strong> (
              <span className="font-tabular">
                {optInSelection?.stop.pickupTime} / {optInSelection?.stop.dropTime}
              </span>
              )
            </p>
            <p>
              <span className="text-[#64748B]">Monthly Rate:</span>{' '}
              <strong className="font-tabular">₹{money(optInSelection?.stop.monthlyFee)}</strong>
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#334155]">Billing Cycle</label>
            <select
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value)}
              className="w-full rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-sm focus:border-[#C89B3C] focus:outline-none"
            >
              <option value="MONTHLY">Monthly (1x Monthly Fee)</option>
              <option value="QUARTERLY">Quarterly (3x Monthly Fee)</option>
            </select>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#E6D5A9] bg-[#FBF6EA] px-4 py-2.5 text-xs">
            <span className="font-medium text-[#334155]">Fee Added to Fee Management:</span>
            <span className="font-tabular text-base font-bold text-[#0A2240]">₹{money(computedFee)}</span>
          </div>

          <p className="text-[11px] text-[#64748B]">
            Note: This transport fee record will be created directly inside your{' '}
            <strong>Fee Management</strong> tab (any eligible awarded scholarship concession applies
            automatically).
          </p>

          <div className="flex justify-end gap-2 border-t border-[#F1F3F6] pt-3">
            <button
              type="button"
              onClick={() => setOptInSelection(null)}
              className="rounded-lg border border-[#E6E8EC] px-4 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:bg-[#FBF6EA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-60"
            >
              {submitting ? 'Confirming...' : 'Confirm & Enroll'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={optOutOpen}
        onClose={() => setOptOutOpen(false)}
        onConfirm={handleConfirmOptOut}
        title="Cancel Transport Enrollment"
        message="Cancel your school bus transport enrollment? Unpaid pending transport fee records will be removed automatically."
        confirmLabel="Confirm Cancellation"
        loading={optingOut}
        error={optOutError}
      />
    </section>
  );
}
