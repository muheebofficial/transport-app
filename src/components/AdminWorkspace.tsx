import React, { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Download,
  Lock,
  RefreshCw,
  Shield,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { VEHICLE_TIERS } from '../data/nigerianRoutes';
import { useApp } from '../context/AppContext';
import {
  formatNaira,
  type AdminTier,
  type VehicleType,
} from '../types/campusRide';
import { LiveRouteMap, type MapVehiclePin } from './LiveRouteMap';

type AdminTab =
  | 'analytics'
  | 'trips'
  | 'verifications'
  | 'drivers'
  | 'rbac';

const TIER_LABELS: Record<AdminTier, string> = {
  super_admin: 'Tier 1 · Super Admin',
  fleet_ops: 'Tier 2 · Fleet Operations',
  verification_officer: 'Tier 3 · ID Verification Officer',
  finance_auditor: 'Tier 4 · Finance & Audit',
};

export const AdminWorkspace: React.FC = () => {
  const {
    adminTier,
    allRidesAdmin,
    allUsersAdmin,
    allDrivers,
    allAdmins,
    auditLogs,
    routes,
    userLocation,
    requestGoogleLocation,
    verifyStudentAdmin,
    approveDriverAdmin,
    grantAdminTier,
    revokeAdminTier,
    toggleWalletFreeze,
    seedInitialData,
    saveRouteAdmin,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [rideFilter, setRideFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // RBAC grant form
  const [rbacUid, setRbacUid] = useState('');
  const [rbacEmail, setRbacEmail] = useState('');
  const [rbacName, setRbacName] = useState('');
  const [rbacTier, setRbacTier] = useState<AdminTier>('fleet_ops');

  // Route price editor
  const [editingRouteId, setEditingRouteId] = useState<string>('');
  const [editBusFare, setEditBusFare] = useState<number>(4800);
  const [editShareFare, setEditShareFare] = useState<number>(7500);
  const [editLuxuryFare, setEditLuxuryFare] = useState<number>(38000);

  const canManageFleet =
    adminTier === 'super_admin' || adminTier === 'fleet_ops';
  const canVerifyStudents =
    adminTier === 'super_admin' || adminTier === 'verification_officer';
  const canManageFinance =
    adminTier === 'super_admin' || adminTier === 'finance_auditor';
  const isSuper = adminTier === 'super_admin';

  const analytics = useMemo(() => {
    const totalGmv = allRidesAdmin
      .filter((r) => r.status !== 'cancelled')
      .reduce((acc, r) => acc + r.finalFareNgn, 0);
    const totalSubsidies = allRidesAdmin
      .filter((r) => r.status !== 'cancelled')
      .reduce((acc, r) => acc + r.discountNgn, 0);
    const activeTrips = allRidesAdmin.filter((r) =>
      ['requested', 'accepted', 'en_route', 'in_progress'].includes(r.status)
    ).length;
    const completedTrips = allRidesAdmin.filter(
      (r) => r.status === 'completed'
    ).length;
    const verifiedStudents = allUsersAdmin.filter(
      (u) => u.verificationStatus === 'verified'
    ).length;
    const pendingVerifications = allUsersAdmin.filter(
      (u) => u.verificationStatus === 'pending'
    ).length;
    const onlineDrivers = allDrivers.filter(
      (d) => d.isOnline && d.isApproved
    ).length;
    const pendingDrivers = allDrivers.filter((d) => !d.isApproved).length;

    const byVehicle: Record<VehicleType, { count: number; revenue: number }> = {
      bus_18: { count: 0, revenue: 0 },
      shared_sedan: { count: 0, revenue: 0 },
      luxury_hire: { count: 0, revenue: 0 },
    };
    allRidesAdmin.forEach((r) => {
      if (r.status === 'cancelled') return;
      byVehicle[r.vehicleType].count += 1;
      byVehicle[r.vehicleType].revenue += r.finalFareNgn;
    });

    const corridorCounts: Record<string, number> = {};
    allRidesAdmin.forEach((r) => {
      const key = `${r.originName} → ${r.destName}`;
      corridorCounts[key] = (corridorCounts[key] || 0) + 1;
    });

    return {
      totalGmv,
      totalSubsidies,
      activeTrips,
      completedTrips,
      verifiedStudents,
      pendingVerifications,
      onlineDrivers,
      pendingDrivers,
      byVehicle,
      topCorridors: Object.entries(corridorCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    };
  }, [allRidesAdmin, allUsersAdmin, allDrivers]);

  const fleetPins = useMemo<MapVehiclePin[]>(() => {
    const drvPins: MapVehiclePin[] = allDrivers
      .filter((d) => d.isApproved)
      .map((d) => ({
        id: d.id || d.userId,
        label: `${d.plateNumber} · ${d.isOnline ? 'Online' : 'Standby'}`,
        subtitle: `${d.displayName} · ${d.vehicleModel}`,
        lat: d.currentLat,
        lng: d.currentLng,
        kind: d.vehicleType,
      }));
    const ridePins: MapVehiclePin[] = allRidesAdmin
      .filter(
        (r) =>
          ['accepted', 'en_route', 'in_progress'].includes(r.status) &&
          typeof r.driverLat === 'number' &&
          typeof r.driverLng === 'number'
      )
      .map((r) => ({
        id: `ride_${r.id}`,
        label: `Trip ${r.boardingPin} · ${r.status}`,
        subtitle: `${r.originName} -> ${r.destName}`,
        lat: r.driverLat!,
        lng: r.driverLng!,
        kind: 'active_ride',
      }));
    return [...drvPins, ...ridePins];
  }, [allDrivers, allRidesAdmin]);

  const filteredRides = useMemo(() => {
    return allRidesAdmin.filter((r) => {
      if (rideFilter !== 'all' && r.status !== rideFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          r.riderName.toLowerCase().includes(q) ||
          r.originName.toLowerCase().includes(q) ||
          r.destName.toLowerCase().includes(q) ||
          r.boardingPin.includes(q)
        );
      }
      return true;
    });
  }, [allRidesAdmin, rideFilter, searchQuery]);

  const handleExportCSV = () => {
    const header = [
      'RideID',
      'Rider',
      'University',
      'Origin',
      'Destination',
      'Vehicle',
      'Seats',
      'FinalFareNGN',
      'Status',
      'PaymentStatus',
    ];
    const rows = filteredRides.map((r) => [
      r.id,
      `"${r.riderName}"`,
      `"${r.riderUniversity}"`,
      `"${r.originName}"`,
      `"${r.destName}"`,
      r.vehicleType,
      String(r.seatsBooked),
      String(r.finalFareNgn),
      r.status,
      r.paymentStatus,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campusride-trips-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', 'Exported trips ledger CSV.');
  };

  const handleGrantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rbacUid.trim() || !rbacEmail.trim() || !rbacName.trim()) return;
    await grantAdminTier({
      uid: rbacUid,
      email: rbacEmail,
      displayName: rbacName,
      tier: rbacTier,
    });
    setRbacUid('');
    setRbacEmail('');
    setRbacName('');
  };

  const handleSaveRoutePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = routes.find((r) => r.id === editingRouteId);
    if (!target) return;
    await saveRouteAdmin({
      ...target,
      busFareNgn: editBusFare,
      shareFareNgn: editShareFare,
      luxuryFareNgn: editLuxuryFare,
    });
    setEditingRouteId('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      {/* Admin Header & Multi-Tier RBAC Indicator */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            {adminTier ? TIER_LABELS[adminTier] : 'Administrator'} · Multi-Tier
            RBAC Active
          </p>
          <h1 className="mt-1 text-xl md:text-2xl font-bold tracking-tight text-slate-900">
            Master Fleet Operations & Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageFleet && (
            <button
              type="button"
              onClick={seedInitialData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 text-emerald-600" />
              Sync Corridors & Fleet
            </button>
          )}
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: 'analytics', label: 'Fleet & Map' },
                { id: 'trips', label: `Trips (${allRidesAdmin.length})` },
                {
                  id: 'verifications',
                  label: `Student IDs (${analytics.pendingVerifications})`,
                },
                {
                  id: 'drivers',
                  label: `Drivers (${analytics.pendingDrivers})`,
                },
                { id: 'rbac', label: 'RBAC & Audit' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 6-Metric Operational KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Gross Ride Volume</p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900">
            {formatNaira(analytics.totalGmv)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Student Subsidies</p>
          <p className="mt-1 font-mono text-lg font-bold text-emerald-700">
            {formatNaira(analytics.totalSubsidies)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Active Trips</p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900">
            {analytics.activeTrips}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Completed Trips</p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900">
            {analytics.completedTrips}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Online Fleet Units</p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900">
            {analytics.onlineDrivers} / {allDrivers.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Verified Students</p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900">
            {analytics.verifiedStudents} / {allUsersAdmin.length}
          </p>
        </div>
      </div>

      {/* TAB 1: REAL-TIME FLEET MAP & ANALYTICS */}
      {tab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <LiveRouteMap
              vehicles={fleetPins}
              userLocation={userLocation}
              onRequestLocation={() => void requestGoogleLocation()}
              heightClass="h-[400px] md:h-[460px]"
            />

            {/* Corridor Pricing Management */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Interstate Corridor Pricing Controls
                </h2>
                <span className="text-xs text-slate-500">
                  {routes.length} active corridors
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Code</th>
                      <th className="py-2.5 px-4">Route</th>
                      <th className="py-2.5 px-4 text-right">18-Seater</th>
                      <th className="py-2.5 px-4 text-right">Ride-Share</th>
                      <th className="py-2.5 px-4 text-right">Luxury</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {routes.map((rt) => (
                      <tr key={rt.id}>
                        <td className="py-2.5 px-4 font-mono font-semibold text-emerald-700">
                          {rt.code}
                        </td>
                        <td className="py-2.5 px-4 text-slate-900">
                          {rt.originCity} → {rt.destCity}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {formatNaira(rt.busFareNgn)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {formatNaira(rt.shareFareNgn)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {formatNaira(rt.luxuryFareNgn)}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {canManageFleet && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRouteId(rt.id);
                                setEditBusFare(rt.busFareNgn);
                                setEditShareFare(rt.shareFareNgn);
                                setEditLuxuryFare(rt.luxuryFareNgn);
                              }}
                              className="text-emerald-700 font-medium hover:underline cursor-pointer"
                            >
                              Edit Fares
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {editingRouteId && (
                <form
                  onSubmit={handleSaveRoutePricing}
                  className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-end gap-3"
                >
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      18-Seater (₦)
                    </label>
                    <input
                      type="number"
                      min={500}
                      value={editBusFare}
                      onChange={(e) => setEditBusFare(Number(e.target.value))}
                      className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Ride-Share (₦)
                    </label>
                    <input
                      type="number"
                      min={500}
                      value={editShareFare}
                      onChange={(e) => setEditShareFare(Number(e.target.value))}
                      className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Luxury Hire (₦)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      value={editLuxuryFare}
                      onChange={(e) =>
                        setEditLuxuryFare(Number(e.target.value))
                      }
                      className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Save Fares
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingRouteId('')}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            {/* Revenue by Vehicle Class */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Revenue by Vehicle Class
                </h2>
                <Activity className="h-4 w-4 text-emerald-600" />
              </div>

              {(Object.keys(VEHICLE_TIERS) as VehicleType[]).map((vt) => {
                const stat = analytics.byVehicle[vt];
                const share =
                  analytics.totalGmv > 0
                    ? Math.round((stat.revenue / analytics.totalGmv) * 100)
                    : 0;
                return (
                  <div key={vt} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        {VEHICLE_TIERS[vt].shortLabel} ({stat.count})
                      </span>
                      <span className="font-mono font-semibold text-slate-900">
                        {formatNaira(stat.revenue)} · {share}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Top Corridors */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Top Demand Corridors
              </h2>
              <div className="divide-y divide-slate-100 text-xs">
                {analytics.topCorridors.map(([corridor, count]) => (
                  <div
                    key={corridor}
                    className="py-2 flex justify-between gap-2"
                  >
                    <span className="text-slate-700 truncate">{corridor}</span>
                    <span className="font-mono font-semibold text-slate-900 shrink-0">
                      {count} trips
                    </span>
                  </div>
                ))}
                {analytics.topCorridors.length === 0 && (
                  <p className="py-4 text-slate-500">
                    Trip demand analytics will populate as bookings arrive.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TRIPS LEDGER */}
      {tab === 'trips' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rider, corridor, PIN..."
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
              />
              <select
                value={rideFilter}
                onChange={(e) => setRideFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="requested">Requested</option>
                <option value="accepted">Accepted</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Corridor</th>
                  <th className="py-3 px-4">Vehicle</th>
                  <th className="py-3 px-4">Driver</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Fare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRides.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">
                        {r.riderName}
                      </p>
                      <p className="text-slate-500">{r.riderUniversity}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-800">
                      {r.originName} → {r.destName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {VEHICLE_TIERS[r.vehicleType]?.shortLabel} · {r.seatsBooked}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {r.driverName || 'Unassigned'}
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-800">
                      {r.status.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900">
                      {formatNaira(r.finalFareNgn)}
                    </td>
                  </tr>
                ))}
                {filteredRides.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 px-4 text-center text-slate-500"
                    >
                      No trips match the selected filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STUDENT ID VERIFICATIONS & WALLET COMPLIANCE */}
      {tab === 'verifications' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Student ID Verification & Wallet Compliance
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              {allUsersAdmin.length} registered accounts
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Name & Email</th>
                  <th className="py-3 px-4">University</th>
                  <th className="py-3 px-4">Matric No.</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {allUsersAdmin.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">
                        {u.displayName}
                      </p>
                      <p className="text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {u.university || 'Not set'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-800">
                      {u.matricNumber || '—'}
                    </td>
                    <td className="py-3 px-4 capitalize font-medium">
                      <span
                        className={
                          u.verificationStatus === 'verified'
                            ? 'text-emerald-700'
                            : u.verificationStatus === 'pending'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }
                      >
                        {u.verificationStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {canVerifyStudents && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                verifyStudentAdmin(u.uid, 'verified')
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                verifyStudentAdmin(u.uid, 'rejected')
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                              Reject
                            </button>
                          </>
                        )}
                        {canManageFinance && (
                          <button
                            type="button"
                            onClick={() => toggleWalletFreeze(u.uid, true)}
                            title="Freeze wallet for compliance"
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Lock className="h-3 w-3" />
                            Freeze
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: DRIVER ONBOARDING APPROVALS */}
      {tab === 'drivers' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Fleet Drivers & Vehicle Clearances
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              {allDrivers.length} fleet units
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Driver</th>
                  <th className="py-3 px-4">Vehicle & Plate</th>
                  <th className="py-3 px-4">License No.</th>
                  <th className="py-3 px-4">Duty</th>
                  <th className="py-3 px-4 text-right">Earnings</th>
                  <th className="py-3 px-4 text-right">Approval</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {allDrivers.map((d) => {
                  const docId = d.id || d.userId;
                  return (
                    <tr key={docId}>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {d.displayName}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-slate-800">{d.vehicleModel}</p>
                        <p className="font-mono text-slate-500">
                          {d.plateNumber} · {d.capacity} seats
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {d.licenseNumber}
                      </td>
                      <td className="py-3 px-4">
                        {d.isOnline ? 'Online' : 'Offline'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900">
                        {formatNaira(d.earningsNgn)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canManageFleet && (
                          <button
                            type="button"
                            onClick={() =>
                              approveDriverAdmin(docId, !d.isApproved)
                            }
                            className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
                              d.isApproved
                                ? 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {d.isApproved ? 'Suspend' : 'Approve Driver'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: MULTI-TIER RBAC & AUDIT LOGS */}
      {tab === 'rbac' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleGrantAdmin}
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Assign Multi-Tier Admin Role
                </h2>
              </div>
              {!isSuper && (
                <p className="text-xs text-amber-700">
                  Only Tier 1 Super Admins can modify RBAC assignments.
                </p>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Firebase User UID
                </label>
                <input
                  type="text"
                  required
                  disabled={!isSuper}
                  value={rbacUid}
                  onChange={(e) => setRbacUid(e.target.value)}
                  placeholder="User UID from Firebase Auth"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono disabled:bg-slate-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Staff Name
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!isSuper}
                    value={rbacName}
                    onChange={(e) => setRbacName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Staff Email
                  </label>
                  <input
                    type="email"
                    required
                    disabled={!isSuper}
                    value={rbacEmail}
                    onChange={(e) => setRbacEmail(e.target.value)}
                    placeholder="ops@campusride.ng"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  RBAC Access Tier
                </label>
                <select
                  disabled={!isSuper}
                  value={rbacTier}
                  onChange={(e) => setRbacTier(e.target.value as AdminTier)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs disabled:bg-slate-50"
                >
                  <option value="fleet_ops">
                    Tier 2 · Fleet Operations (Drivers & Routes)
                  </option>
                  <option value="verification_officer">
                    Tier 3 · Verification Officer (Student IDs)
                  </option>
                  <option value="finance_auditor">
                    Tier 4 · Finance Auditor (Wallets & CSV)
                  </option>
                  <option value="super_admin">
                    Tier 1 · Super Admin (Full System)
                  </option>
                </select>
              </div>
              <button
                type="submit"
                disabled={!isSuper}
                className="w-full min-h-[42px] rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                Grant RBAC Access
              </button>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Active Administrators ({allAdmins.length + 1})
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-2.5 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Master Bootstrap Owner
                    </p>
                    <p className="text-slate-500">sulaimanmuheeb4@gmail.com</p>
                  </div>
                  <span className="font-mono text-emerald-700 font-semibold">
                    super_admin
                  </span>
                </div>
                {allAdmins.map((adm) => (
                  <div
                    key={adm.uid}
                    className="py-2.5 flex justify-between items-center gap-2"
                  >
                    <div>
                      <p className="font-medium text-slate-900">
                        {adm.displayName}
                      </p>
                      <p className="text-slate-500">{adm.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-700">
                        {adm.tier}
                      </span>
                      {isSuper && adm.isActive && (
                        <button
                          type="button"
                          onClick={() => revokeAdminTier(adm.uid)}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Immutable Security & Admin Audit Log
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">
                          {log.actorEmail}
                        </p>
                        <p className="font-mono text-slate-500">
                          {log.actorTier}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-emerald-700">
                        {log.action}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{log.details}</td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-6 px-4 text-center text-slate-500"
                      >
                        Administrative actions are recorded here automatically.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
