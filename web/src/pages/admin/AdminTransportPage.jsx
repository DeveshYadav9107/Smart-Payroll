import { useCallback, useEffect, useState } from 'react';
import {
  Bus,
  CaretDown,
  CaretUp,
  MagnifyingGlass,
  MapPin,
  PencilSimple,
  Plus,
  Trash,
  Users,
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

const emptyRouteForm = {
  routeCode: '',
  routeName: '',
  campusName: 'Sulkha Campus',
  vehicleNumber: '',
  driverName: '',
  driverPhone: '',
  attendantName: '',
  capacity: '40',
  isActive: true,
};

const emptyStopForm = {
  stopName: '',
  pickupTime: '07:15 AM',
  dropTime: '02:45 PM',
  distanceKm: '',
  monthlyFee: '',
  sequenceOrder: '1',
  isActive: true,
};

export function AdminTransportPage({ embedded = false } = {}) {
  const [activeTab, setActiveTab] = useState('routes'); // 'routes' | 'allocations'

  const [routes, setRoutes] = useState([]);
  const [expandedRoutes, setExpandedRoutes] = useState({});
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Route Modal
  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);
  const [routeForm, setRouteForm] = useState(emptyRouteForm);
  const [savingRoute, setSavingRoute] = useState(false);
  const [routeFormError, setRouteFormError] = useState('');

  // Stop Modal
  const [stopModalOpen, setStopModalOpen] = useState(false);
  const [stopParentRoute, setStopParentRoute] = useState(null);
  const [editingStop, setEditingStop] = useState(null);
  const [stopForm, setStopForm] = useState(emptyStopForm);
  const [savingStop, setSavingStop] = useState(false);
  const [stopFormError, setStopFormError] = useState('');

  // Allocations tab state
  const [allocations, setAllocations] = useState([]);
  const [loadingAllocations, setLoadingAllocations] = useState(false);
  const [allocRouteFilter, setAllocRouteFilter] = useState('');
  const [allocStatusFilter, setAllocStatusFilter] = useState('');
  const [allocSearch, setAllocSearch] = useState('');

  const loadRoutes = useCallback(async () => {
    setLoadingRoutes(true);
    setError('');
    try {
      const res = await adminApi.listTransportRoutes();
      const list = res.data?.routes || [];
      setRoutes(list);
      setExpandedRoutes((prev) => {
        const next = { ...prev };
        for (const r of list) {
          if (next[r.id] === undefined) next[r.id] = true;
        }
        return next;
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch transport routes.'));
    } finally {
      setLoadingRoutes(false);
    }
  }, []);

  const loadAllocations = useCallback(async () => {
    setLoadingAllocations(true);
    setError('');
    try {
      const res = await adminApi.listTransportAllocations({
        ...(allocRouteFilter ? { routeId: allocRouteFilter } : {}),
        ...(allocStatusFilter ? { status: allocStatusFilter } : {}),
        ...(allocSearch.trim() ? { search: allocSearch.trim() } : {}),
      });
      setAllocations(res.data?.allocations || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch opted students.'));
    } finally {
      setLoadingAllocations(false);
    }
  }, [allocRouteFilter, allocStatusFilter, allocSearch]);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  useEffect(() => {
    if (activeTab === 'allocations') {
      loadAllocations();
    }
  }, [activeTab, loadAllocations]);

  const toggleExpand = (routeId) => {
    setExpandedRoutes((prev) => ({ ...prev, [routeId]: !prev[routeId] }));
  };

  // Route handlers
  const openCreateRoute = () => {
    setEditingRoute(null);
    setRouteForm(emptyRouteForm);
    setRouteFormError('');
    setRouteModalOpen(true);
  };

  const openEditRoute = (route) => {
    setEditingRoute(route);
    setRouteForm({
      routeCode: route.routeCode || '',
      routeName: route.routeName || '',
      campusName: route.campusName || '',
      vehicleNumber: route.vehicleNumber || '',
      driverName: route.driverName || '',
      driverPhone: route.driverPhone || '',
      attendantName: route.attendantName || '',
      capacity: String(route.capacity ?? 40),
      isActive: Boolean(route.isActive),
    });
    setRouteFormError('');
    setRouteModalOpen(true);
  };

  const handleSaveRoute = async (e) => {
    e.preventDefault();
    setSavingRoute(true);
    setRouteFormError('');
    try {
      const payload = {
        routeCode: routeForm.routeCode.trim(),
        routeName: routeForm.routeName.trim(),
        campusName: routeForm.campusName.trim(),
        vehicleNumber: routeForm.vehicleNumber.trim() || null,
        driverName: routeForm.driverName.trim() || null,
        driverPhone: routeForm.driverPhone.trim() || null,
        attendantName: routeForm.attendantName.trim() || null,
        capacity: Number(routeForm.capacity || 40),
        isActive: Boolean(routeForm.isActive),
      };
      if (editingRoute) {
        const res = await adminApi.updateTransportRoute(editingRoute.id, payload);
        setNotice(res.message || 'Route updated.');
      } else {
        const res = await adminApi.createTransportRoute(payload);
        setNotice(res.message || 'Route created.');
      }
      setRouteModalOpen(false);
      await loadRoutes();
    } catch (err) {
      setRouteFormError(extractApiError(err, 'Failed to save transport route.'));
    } finally {
      setSavingRoute(false);
    }
  };

  const handleDeleteRoute = async (route) => {
    if (
      !window.confirm(
        `Delete transport route ${route.routeCode} (${route.routeName}) and its stops?`
      )
    ) {
      return;
    }
    setError('');
    try {
      const res = await adminApi.deleteTransportRoute(route.id);
      setNotice(res.message || 'Route deleted.');
      await loadRoutes();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete transport route.'));
    }
  };

  // Stop handlers
  const openAddStop = (route) => {
    setStopParentRoute(route);
    setEditingStop(null);
    setStopForm({
      ...emptyStopForm,
      sequenceOrder: String((route.stops?.length || 0) + 1),
    });
    setStopFormError('');
    setStopModalOpen(true);
  };

  const openEditStop = (route, stop) => {
    setStopParentRoute(route);
    setEditingStop(stop);
    setStopForm({
      stopName: stop.stopName || '',
      pickupTime: stop.pickupTime || '',
      dropTime: stop.dropTime || '',
      distanceKm:
        stop.distanceKm !== null && stop.distanceKm !== undefined ? String(stop.distanceKm) : '',
      monthlyFee: String(stop.monthlyFee ?? 0),
      sequenceOrder: String(stop.sequenceOrder ?? 1),
      isActive: Boolean(stop.isActive),
    });
    setStopFormError('');
    setStopModalOpen(true);
  };

  const handleSaveStop = async (e) => {
    e.preventDefault();
    if (!stopParentRoute) return;
    setSavingStop(true);
    setStopFormError('');
    try {
      const payload = {
        stopName: stopForm.stopName.trim(),
        pickupTime: stopForm.pickupTime.trim(),
        dropTime: stopForm.dropTime.trim(),
        distanceKm: stopForm.distanceKm === '' ? null : Number(stopForm.distanceKm),
        monthlyFee: Number(stopForm.monthlyFee),
        sequenceOrder: Number(stopForm.sequenceOrder || 1),
        isActive: Boolean(stopForm.isActive),
      };
      if (editingStop) {
        const res = await adminApi.updateTransportStop(editingStop.id, payload);
        setNotice(res.message || 'Stop updated.');
      } else {
        const res = await adminApi.createTransportStop(stopParentRoute.id, payload);
        setNotice(res.message || 'Stop added to route.');
      }
      setStopModalOpen(false);
      await loadRoutes();
    } catch (err) {
      setStopFormError(extractApiError(err, 'Failed to save stop.'));
    } finally {
      setSavingStop(false);
    }
  };

  const handleDeleteStop = async (stop) => {
    if (!window.confirm(`Delete stop "${stop.stopName}"?`)) return;
    setError('');
    try {
      const res = await adminApi.deleteTransportStop(stop.id);
      setNotice(res.message || 'Stop deleted.');
      await loadRoutes();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete stop.'));
    }
  };

  return (
    <section className="space-y-6">
      <div className={`flex flex-wrap items-center gap-3 ${embedded ? 'justify-end' : 'justify-between'}`}>
        {!embedded && (
          <div>
            <h1 className="text-lg font-bold text-[#0B2545]">Transport &amp; Bus Routes</h1>
            <p className="text-xs text-slate-500">
              Configure school bus routes, pickup/drop stops, INR monthly fees, and monitor student
              opt-ins
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl border border-[#E5E9F2] bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('routes')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'routes'
                  ? 'bg-[#0B2545] text-[#E3C68A]'
                  : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
              }`}
            >
              Routes &amp; Stops
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('allocations')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'allocations'
                  ? 'bg-[#0B2545] text-[#E3C68A]'
                  : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
              }`}
            >
              Opted Students
            </button>
          </div>

          {activeTab === 'routes' && (
            <button
              type="button"
              onClick={openCreateRoute}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
            >
              <Plus className="h-4 w-4 text-[#E8CA7A]" />
              Add Route
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm text-[#047857]">
          <span>{notice}</span>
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

      {activeTab === 'routes' ? (
        loadingRoutes ? (
          <div className="prestige-card rounded-xl p-8 text-center text-sm text-[#64748B]">
            Loading transport routes...
          </div>
        ) : routes.length === 0 ? (
          <div className="prestige-card rounded-xl p-8 text-center text-sm text-[#64748B]">
            No transport routes configured yet. Click &ldquo;Add Route&rdquo; to create one.
          </div>
        ) : (
          <div className="space-y-4">
            {routes.map((route) => {
              const isOpen = expandedRoutes[route.id] !== false;
              const stops = route.stops || [];

              return (
                <div
                  key={route.id}
                  className="prestige-card overflow-hidden rounded-xl"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EC] bg-[#FAF9F6] px-4 py-3.5">
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-[#0A2240] p-2 text-[#E8CA7A]">
                        <Bus className="h-5 w-5" weight="duotone" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-tabular text-xs font-bold text-[#8C6A22]">
                            {route.routeCode}
                          </span>
                          <h2 className="font-heading text-sm font-bold text-[#0A2240]">
                            {route.routeName}
                          </h2>
                          <StatusBadge label={route.campusName} tone="gold" />
                          <StatusBadge
                            label={route.isActive ? 'ACTIVE' : 'INACTIVE'}
                            tone={route.isActive ? 'success' : 'neutral'}
                          />
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          Bus: <span className="font-tabular font-medium text-[#334155]">{route.vehicleNumber || '-'}</span> •
                          Driver: <span className="font-medium text-[#334155]">{route.driverName || '-'}</span>{' '}
                          <span className="font-tabular">{route.driverPhone ? `(${route.driverPhone})` : ''}</span> • Capacity:{' '}
                          <span className="font-tabular font-semibold text-[#0A2240]">
                            {route.activeStudentsCount ?? 0} / {route.capacity}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openAddStop(route)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6D5A9] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#8C6A22]" />
                        Add Stop
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditRoute(route)}
                        className="rounded-lg border border-[#E6E8EC] bg-white p-1.5 text-[#0A2240] transition-colors hover:bg-[#FBF6EA]"
                        title="Edit Route"
                      >
                        <PencilSimple className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRoute(route)}
                        className="rounded-lg border border-[#FECACA] bg-white p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                        title="Delete Route"
                      >
                        <Trash className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleExpand(route.id)}
                        className="rounded-lg border border-[#E6E8EC] bg-white p-1.5 text-[#64748B] transition-colors hover:bg-[#FAF9F6]"
                        title="Toggle Stops"
                      >
                        {isOpen ? (
                          <CaretUp className="h-4 w-4" weight="bold" />
                        ) : (
                          <CaretDown className="h-4 w-4" weight="bold" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="overflow-x-auto">
                      {stops.length === 0 ? (
                        <div className="px-4 py-5 text-center text-xs text-slate-500">
                          No stops added to this route yet.
                        </div>
                      ) : (
                        <table className="min-w-full divide-y divide-[#E5E9F2] text-sm">
                          <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">#</th>
                              <th className="px-4 py-2.5">Stop Name</th>
                              <th className="px-4 py-2.5">Pickup</th>
                              <th className="px-4 py-2.5">Drop</th>
                              <th className="px-4 py-2.5">Distance</th>
                              <th className="px-4 py-2.5">Monthly Fee</th>
                              <th className="px-4 py-2.5">Status</th>
                              <th className="px-4 py-2.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E5E9F2]">
                            {stops.map((stop) => (
                              <tr key={stop.id} className="hover:bg-[#FAF9F6]">
                                <td className="font-tabular px-4 py-2.5 text-xs font-semibold text-[#64748B]">
                                  {stop.sequenceOrder}
                                </td>
                                <td className="px-4 py-2.5 font-medium text-[#0A2240]">
                                  <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 text-[#C89B3C]" weight="duotone" />
                                    {stop.stopName}
                                  </span>
                                </td>
                                <td className="font-tabular px-4 py-2.5 text-xs text-[#334155]">
                                  {stop.pickupTime}
                                </td>
                                <td className="font-tabular px-4 py-2.5 text-xs text-[#334155]">
                                  {stop.dropTime}
                                </td>
                                <td className="font-tabular px-4 py-2.5 text-xs text-[#64748B]">
                                  {stop.distanceKm !== null && stop.distanceKm !== undefined
                                    ? `${stop.distanceKm} km`
                                    : '-'}
                                </td>
                                <td className="font-tabular px-4 py-2.5 font-semibold text-[#0A2240]">
                                  {formatInr(stop.monthlyFee)}/mo
                                </td>
                                <td className="px-4 py-2.5">
                                  <StatusBadge
                                    label={stop.isActive ? 'Active' : 'Inactive'}
                                    tone={stop.isActive ? 'success' : 'neutral'}
                                  />
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEditStop(route, stop)}
                                      className="rounded border border-[#E6E8EC] p-1 text-[#0A2240] transition-colors hover:bg-[#FBF6EA]"
                                      title="Edit Stop"
                                    >
                                      <PencilSimple className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteStop(stop)}
                                      className="rounded border border-[#FECACA] p-1 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                                      title="Delete Stop"
                                    >
                                      <Trash className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {/* Allocations Filter Bar */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5E9F2] bg-white p-4 shadow-xs">
            <div className="min-w-[200px]">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Route
              </label>
              <select
                value={allocRouteFilter}
                onChange={(e) => setAllocRouteFilter(e.target.value)}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm text-[#0B2545] focus:border-[#C5A059] focus:outline-none"
              >
                <option value="">All Routes</option>
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.routeCode} — {r.routeName}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[160px]">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Status
              </label>
              <select
                value={allocStatusFilter}
                onChange={(e) => setAllocStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-[#E5E9F2] bg-white px-3 py-2 text-sm text-[#0B2545] focus:border-[#C5A059] focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="OPTED_OUT">OPTED_OUT</option>
              </select>
            </div>

            <div className="min-w-[220px] flex-1">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Search Student
              </label>
              <div className="relative">
                <MagnifyingGlass className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
                <input
                  type="text"
                  value={allocSearch}
                  onChange={(e) => setAllocSearch(e.target.value)}
                  placeholder="Name, student code, or roll no..."
                  className="w-full rounded-lg border border-[#E6E8EC] py-2 pl-9 pr-3 text-sm focus:border-[#C89B3C] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="prestige-card overflow-hidden rounded-xl">
            <div className="flex items-center gap-2 border-b border-[#E6E8EC] bg-[#FAF9F6] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A2240]">
              <Users className="h-4 w-4 text-[#C89B3C]" weight="duotone" />
              Opted Students ({allocations.length})
            </div>

            {loadingAllocations ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Loading student transport allocations...
              </div>
            ) : allocations.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No student transport allocations found for the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E5E9F2] text-sm">
                  <thead className="bg-[#FAF6EC] text-left text-xs font-semibold uppercase tracking-wider text-[#0B2545]">
                    <tr>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Class / Sec</th>
                      <th className="px-4 py-3">Route</th>
                      <th className="px-4 py-3">Stop &amp; Timing</th>
                      <th className="px-4 py-3">Cycle</th>
                      <th className="px-4 py-3">Opted Fee</th>
                      <th className="px-4 py-3">Opted On</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E9F2]">
                    {allocations.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAF6EC]/40">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#0B2545]">
                            {item.student?.firstName} {item.student?.lastName}
                          </div>
                          <div className="font-mono text-xs text-slate-500">
                            {item.student?.studentCode} • Roll {item.student?.rollNumber}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {item.student?.className} — {item.student?.section}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#0B2545]">
                            {item.route?.routeCode}
                          </div>
                          <div className="text-xs text-slate-500">{item.route?.routeName}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#0B2545]">
                            {item.stop?.stopName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {item.stop?.pickupTime} / {item.stop?.dropTime}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-[#334155]">
                          {item.billingCycle}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#0B2545]">
                          {formatInr(item.optedFeeAmount)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatDate(item.optedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            label={item.status}
                            tone={item.status === 'ACTIVE' ? 'success' : 'neutral'}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Route Create/Edit Modal */}
      <ModalShell
        isOpen={routeModalOpen}
        onClose={() => setRouteModalOpen(false)}
        title={editingRoute ? `Edit Route ${editingRoute.routeCode}` : 'Add Transport Route'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveRoute} className="space-y-4">
          {routeFormError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {routeFormError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Route Code *
              </label>
              <input
                type="text"
                required
                value={routeForm.routeCode}
                onChange={(e) => setRouteForm((p) => ({ ...p, routeCode: e.target.value }))}
                placeholder="e.g. RT-05"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Campus Name *
              </label>
              <input
                type="text"
                required
                value={routeForm.campusName}
                onChange={(e) => setRouteForm((p) => ({ ...p, campusName: e.target.value }))}
                placeholder="e.g. Sulkha Campus"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Route Name *
              </label>
              <input
                type="text"
                required
                value={routeForm.routeName}
                onChange={(e) => setRouteForm((p) => ({ ...p, routeName: e.target.value }))}
                placeholder="e.g. Rewari Sec. 4 to Sulkha Campus"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Vehicle Number
              </label>
              <input
                type="text"
                value={routeForm.vehicleNumber}
                onChange={(e) => setRouteForm((p) => ({ ...p, vehicleNumber: e.target.value }))}
                placeholder="HR-36-AB-1042"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Seat Capacity *
              </label>
              <input
                type="number"
                required
                min="1"
                max="200"
                value={routeForm.capacity}
                onChange={(e) => setRouteForm((p) => ({ ...p, capacity: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Driver Name
              </label>
              <input
                type="text"
                value={routeForm.driverName}
                onChange={(e) => setRouteForm((p) => ({ ...p, driverName: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Driver Phone
              </label>
              <input
                type="text"
                value={routeForm.driverPhone}
                onChange={(e) => setRouteForm((p) => ({ ...p, driverPhone: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Bus Attendant Name
              </label>
              <input
                type="text"
                value={routeForm.attendantName}
                onChange={(e) => setRouteForm((p) => ({ ...p, attendantName: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-[#0B2545]">
              <input
                type="checkbox"
                checked={routeForm.isActive}
                onChange={(e) => setRouteForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="h-4 w-4 accent-[#0B2545]"
              />
              Route is active and visible for student enrollment
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E5E9F2] pt-3">
            <button
              type="button"
              onClick={() => setRouteModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingRoute}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {savingRoute ? 'Saving...' : editingRoute ? 'Save Changes' : 'Create Route'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Stop Create/Edit Modal */}
      <ModalShell
        isOpen={stopModalOpen}
        onClose={() => setStopModalOpen(false)}
        title={
          editingStop
            ? `Edit Stop — ${editingStop.stopName}`
            : `Add Stop to ${stopParentRoute?.routeCode || ''}`
        }
        subtitle={stopParentRoute?.routeName}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveStop} className="space-y-4">
          {stopFormError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {stopFormError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Stop Name *
              </label>
              <input
                type="text"
                required
                value={stopForm.stopName}
                onChange={(e) => setStopForm((p) => ({ ...p, stopName: e.target.value }))}
                placeholder="e.g. Sector 4 Market Gate"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Pickup Time *
              </label>
              <input
                type="text"
                required
                value={stopForm.pickupTime}
                onChange={(e) => setStopForm((p) => ({ ...p, pickupTime: e.target.value }))}
                placeholder="07:15 AM"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Drop Time *
              </label>
              <input
                type="text"
                required
                value={stopForm.dropTime}
                onChange={(e) => setStopForm((p) => ({ ...p, dropTime: e.target.value }))}
                placeholder="02:45 PM"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Monthly Fee (INR) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={stopForm.monthlyFee}
                onChange={(e) => setStopForm((p) => ({ ...p, monthlyFee: e.target.value }))}
                placeholder="1400"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Distance (km)
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={stopForm.distanceKm}
                onChange={(e) => setStopForm((p) => ({ ...p, distanceKm: e.target.value }))}
                placeholder="Optional"
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                Sequence Order *
              </label>
              <input
                type="number"
                required
                min="1"
                value={stopForm.sequenceOrder}
                onChange={(e) => setStopForm((p) => ({ ...p, sequenceOrder: e.target.value }))}
                className="w-full rounded-lg border border-[#E5E9F2] px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[#0B2545]">
                <input
                  type="checkbox"
                  checked={stopForm.isActive}
                  onChange={(e) => setStopForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="h-4 w-4 accent-[#0B2545]"
                />
                Stop active
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E5E9F2] pt-3">
            <button
              type="button"
              onClick={() => setStopModalOpen(false)}
              className="rounded-lg border border-[#E5E9F2] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingStop}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
            >
              {savingStop ? 'Saving...' : editingStop ? 'Save Stop' : 'Add Stop'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  );
}
