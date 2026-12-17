import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bus,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  MapPin,
  Phone,
  XCircle,
} from 'lucide-react';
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
        res.message || 'Transport facility opted in and synced with Fee Management.'
      );
      await loadTransport();
    } catch (err) {
      setModalError(extractApiError(err, 'Unable to opt into selected route/stop.'));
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
      setNotice(res.message || 'Transport facility opted out.');
      await loadTransport();
    } catch (err) {
      setOptOutError(extractApiError(err, 'Unable to opt out of transport.'));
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
        <h1 className="text-lg font-bold text-[#0B2545]">Facilities &amp; Transport</h1>
        <p className="text-xs text-slate-500">
          Select a school bus route and pickup/drop stop; transport fees sync directly with Fee
          Management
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

      {/* Current Transport Status Card */}
      <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FAF6EC] text-[#85662D]">
              <Bus className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[#0B2545]">Current Transport Status</h2>
                <StatusBadge
                  label={activeAlloc ? 'ACTIVE' : 'NOT OPTED'}
                  tone={activeAlloc ? 'success' : 'neutral'}
                />
              </div>

              {activeAlloc ? (
                <div className="mt-2 grid gap-x-6 gap-y-1 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
                  <p>
                    <span className="text-slate-400">Route:</span>{' '}
                    <strong className="text-[#0B2545]">
                      {activeAlloc.route?.routeCode} — {activeAlloc.route?.routeName}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-400">Stop:</span>{' '}
                    <strong className="text-[#0B2545]">{activeAlloc.stop?.stopName}</strong>
                  </p>
                  <p>
                    <span className="text-slate-400">Timings:</span>{' '}
                    <strong>
                      {activeAlloc.stop?.pickupTime} / {activeAlloc.stop?.dropTime}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-400">Vehicle:</span>{' '}
                    <span className="font-mono font-medium text-[#0B2545]">
                      {activeAlloc.route?.vehicleNumber || 'TBA'}
                    </span>
                  </p>
                  <p className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-[#C5A059]" />
                    <span>
                      Driver: {activeAlloc.route?.driverName || 'TBA'}{' '}
                      {activeAlloc.route?.driverPhone ? `(${activeAlloc.route.driverPhone})` : ''}
                    </span>
                  </p>
                  <p>
                    <span className="text-slate-400">Fee ({activeAlloc.billingCycle}):</span>{' '}
                    <strong className="text-[#0B2545]">₹{money(activeAlloc.optedFeeAmount)}</strong>
                  </p>
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  You have not opted for school bus transport yet. Browse routes below to select a
                  stop.
                </p>
              )}
            </div>
          </div>

          {activeAlloc && (
            <div className="flex flex-wrap gap-2">
              <Link
                to="/student/fees"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#123663]"
              >
                <span>Go to Pay Fee</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#E3C68A]" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setOptOutError('');
                  setOptOutOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Opt Out</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Route Explorer */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#0B2545]">Available Routes &amp; Stops</h2>

        {loading ? (
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
            Loading school bus routes...
          </div>
        ) : routes.length === 0 ? (
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-xs text-slate-500">
            No active transport routes configured yet.
          </div>
        ) : (
          <div className="space-y-3">
            {routes.map((route) => {
              const isOpen = Boolean(expandedRouteIds[route.id]);
              return (
                <div
                  key={route.id}
                  className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleRoute(route.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 bg-[#FAF6EC]/60 px-5 py-3.5 text-left hover:bg-[#FAF6EC]"
                  >
                    <div className="flex items-center gap-3">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-[#85662D]" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-[#85662D]" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#0B2545] px-2 py-0.5 font-mono text-[11px] font-bold text-[#E3C68A]">
                            {route.routeCode}
                          </span>
                          <span className="text-sm font-bold text-[#0B2545]">
                            {route.routeName}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {route.campusName} • Vehicle: {route.vehicleNumber || 'TBA'} • Driver:{' '}
                          {route.driverName || 'TBA'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-[#85662D]">
                      {route.stops?.length || 0} stops
                    </span>
                  </button>

                  {isOpen && (
                    <div className="overflow-x-auto border-t border-[#E5E9F2]">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-[#FAF6EC] text-[#0B2545]">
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
                        <tbody className="divide-y divide-slate-100">
                          {(route.stops || []).map((stop) => {
                            const isCurrentStop = activeAlloc?.stopId === stop.id;
                            return (
                              <tr key={stop.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-medium text-[#0B2545]">
                                  <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 text-[#C5A059]" />
                                    {stop.stopName}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-slate-700">{stop.pickupTime}</td>
                                <td className="px-4 py-3 text-slate-700">{stop.dropTime}</td>
                                <td className="px-4 py-3 font-semibold text-[#0B2545]">
                                  ₹{money(stop.monthlyFee)}/mo
                                </td>
                                <td className="px-4 py-3 text-right">
                                  {isCurrentStop ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                                      <CheckCircle2 className="h-3 w-3" /> Current Stop
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => openOptInModal(route, stop)}
                                      className="rounded-lg bg-[#0B2545] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#123663]"
                                    >
                                      {activeAlloc ? 'Switch to Stop' : 'Select & Opt In'}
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
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div className="space-y-1.5 rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/70 p-3.5 text-xs">
            <p>
              <span className="text-slate-500">Route:</span>{' '}
              <strong className="text-[#0B2545]">{optInSelection?.route.routeName}</strong>
            </p>
            <p>
              <span className="text-slate-500">Stop:</span>{' '}
              <strong className="text-[#0B2545]">{optInSelection?.stop.stopName}</strong> (
              {optInSelection?.stop.pickupTime} / {optInSelection?.stop.dropTime})
            </p>
            <p>
              <span className="text-slate-500">Monthly Rate:</span>{' '}
              <strong>₹{money(optInSelection?.stop.monthlyFee)}</strong>
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Billing Cycle</label>
            <select
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="MONTHLY">Monthly (1x Monthly Fee)</option>
              <option value="QUARTERLY">Quarterly (3x Monthly Fee)</option>
            </select>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#C5A059]/40 bg-[#FAF6EC] px-4 py-2.5 text-xs">
            <span className="font-medium text-slate-600">Fee Added to Fee Management:</span>
            <span className="text-base font-bold text-[#0B2545]">₹{money(computedFee)}</span>
          </div>

          <p className="text-[11px] text-slate-500">
            Note: This transport fee record will be created directly inside your{' '}
            <strong>Fee Management</strong> tab (any eligible awarded scholarship concession applies
            automatically).
          </p>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setOptInSelection(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {submitting ? 'Confirming...' : 'Confirm & Sync Fee'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={optOutOpen}
        onClose={() => setOptOutOpen(false)}
        onConfirm={handleConfirmOptOut}
        title="Opt Out of Transport"
        message="Opt out of school bus transport? Unpaid pending transport fee records will be removed automatically."
        confirmLabel="Confirm Opt Out"
        loading={optingOut}
        error={optOutError}
      />
    </section>
  );
}
