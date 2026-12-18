import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Navigation,
  Power,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { VEHICLE_TIERS } from '../data/nigerianRoutes';
import { useApp } from '../context/AppContext';
import { formatNaira, type VehicleType } from '../types/campusRide';
import { LiveRouteMap } from './LiveRouteMap';

export const DriverWorkspace: React.FC = () => {
  const {
    myDriverProfile,
    routes,
    driverQueueRides,
    allRidesAdmin,
    myRides,
    isAdmin,
    firebaseUser,
    locationStatus,
    userLocation,
    requestGoogleLocation,
    registerAsDriver,
    toggleDriverOnline,
    acceptRideAsDriver,
    updateRideProgress,
    showToast,
  } = useApp();

  // Registration form state
  const [vehicleType, setVehicleType] = useState<VehicleType>('bus_18');
  const [vehicleModel, setVehicleModel] = useState(
    'Toyota Hiace 18-Seater High Roof'
  );
  const [plateNumber, setPlateNumber] = useState('LAG-802CR');
  const [licenseNumber, setLicenseNumber] = useState('FRSC-LAG-55102');
  const [capacity, setCapacity] = useState(18);
  const [corridorId, setCorridorId] = useState(routes[0]?.id || 'rt_lag_ibd');
  const [regBusy, setRegBusy] = useState(false);

  // Boarding PIN verification input
  const [pinInput, setPinInput] = useState('');

  const assignedActiveRide = useMemo(() => {
    const pool = [...allRidesAdmin, ...myRides];
    return (
      pool.find(
        (r) =>
          r.driverId === firebaseUser?.uid &&
          (r.status === 'accepted' ||
            r.status === 'en_route' ||
            r.status === 'in_progress')
      ) || null
    );
  }, [allRidesAdmin, myRides, firebaseUser?.uid]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegBusy(true);
    try {
      await registerAsDriver({
        vehicleType,
        vehicleModel,
        plateNumber,
        licenseNumber,
        capacity,
        corridorId,
      });
    } finally {
      setRegBusy(false);
    }
  };

  const handleToggleOnline = async (nextOnline: boolean) => {
    if (nextOnline && locationStatus !== 'granted') {
      const granted = await requestGoogleLocation();
      if (!granted) {
        showToast(
          'error',
          'Drivers must enable Google Location before going online for dispatch.'
        );
        return;
      }
    }
    await toggleDriverOnline(nextOnline);
  };

  const handleBroadcastDeviceGPS = async () => {
    if (!assignedActiveRide) return;
    if (userLocation) {
      await updateRideProgress(
        assignedActiveRide,
        assignedActiveRide.status,
        userLocation.lat,
        userLocation.lng
      );
      return;
    }
    const ok = await requestGoogleLocation();
    if (!ok) {
      showToast(
        'error',
        'Enable Google Location in browser settings to broadcast live GPS.'
      );
    }
  };

  const handleSimulateRouteStep = async () => {
    if (!assignedActiveRide) return;
    const curLat = assignedActiveRide.driverLat ?? assignedActiveRide.originLat;
    const curLng = assignedActiveRide.driverLng ?? assignedActiveRide.originLng;
    // Move 25% closer to destination along the interstate corridor
    const nextLat = curLat + (assignedActiveRide.destLat - curLat) * 0.25;
    const nextLng = curLng + (assignedActiveRide.destLng - curLng) * 0.25;
    await updateRideProgress(
      assignedActiveRide,
      assignedActiveRide.status,
      Number(nextLat.toFixed(5)),
      Number(nextLng.toFixed(5))
    );
  };

  const handleVerifyPinAndStart = async () => {
    if (!assignedActiveRide) return;
    if (pinInput.trim() !== assignedActiveRide.boardingPin) {
      showToast(
        'error',
        'Boarding PIN mismatch. Ask the student for their 4-digit ticket PIN.'
      );
      return;
    }
    await updateRideProgress(assignedActiveRide, 'in_progress');
    setPinInput('');
  };

  if (!myDriverProfile) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-8">
        <form
          onSubmit={handleRegister}
          className="rounded-xl border border-slate-200 bg-white p-6 md:p-8 space-y-5"
        >
          <div className="flex items-center gap-3">
            <Truck className="h-6 w-6 text-emerald-600" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Driver & Fleet Vehicle Onboarding
              </h1>
              <p className="text-xs text-slate-600">
                Register your 18-seater shuttle, shared sedan, or luxury hire
                vehicle for Nigerian interstate campus routes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Vehicle Service Class
              </label>
              <select
                value={vehicleType}
                onChange={(e) => {
                  const vt = e.target.value as VehicleType;
                  setVehicleType(vt);
                  setCapacity(vt === 'bus_18' ? 18 : 4);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option value="bus_18">18-Seater Campus Shuttle Bus</option>
                <option value="shared_sedan">Budget Ride-Share Sedan</option>
                <option value="luxury_hire">Private Luxury Car Hire</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Primary Interstate Corridor
              </label>
              <select
                value={corridorId}
                onChange={(e) => setCorridorId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {routes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.code} ({rt.originCity} → {rt.destCity})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Vehicle Make & Model
              </label>
              <input
                type="text"
                required
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Plate Number
              </label>
              <input
                type="text"
                required
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono uppercase focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                FRSC Driver License No.
              </label>
              <input
                type="text"
                required
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono uppercase focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={regBusy}
            className="min-h-[44px] rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
          >
            {regBusy
              ? 'Registering...'
              : isAdmin
                ? 'Activate Driver Vehicle'
                : 'Submit Driver Application'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      {/* Driver Header & Duty Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            {VEHICLE_TIERS[myDriverProfile.vehicleType]?.label} ·{' '}
            <span className="font-mono">{myDriverProfile.plateNumber}</span>
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Driver Trip & Dispatch Console
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            {myDriverProfile.isApproved
              ? 'Approved for interstate campus dispatch'
              : 'Pending Fleet Operations approval'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-slate-500">Net Driver Earnings (85%)</p>
            <p className="font-mono text-lg font-bold text-slate-900">
              {formatNaira(myDriverProfile.earningsNgn)} ·{' '}
              {myDriverProfile.totalTrips} trips
            </p>
          </div>
          <button
            type="button"
            disabled={!myDriverProfile.isApproved}
            onClick={() => void handleToggleOnline(!myDriverProfile.isOnline)}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer ${
              myDriverProfile.isOnline
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <Power className="h-4 w-4" />
            {myDriverProfile.isOnline ? 'Online · Receiving Trips' : 'Go Online'}
          </button>
        </div>
      </div>

      {!myDriverProfile.isApproved && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-center gap-3 text-xs text-amber-900">
          <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
          Your vehicle documents are awaiting approval from Fleet Operations in
          the Master Admin console.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Trip or Incoming Dispatch Queue */}
        <div className="lg:col-span-5 space-y-6">
          {assignedActiveRide ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-700">
                  Active Assigned Trip
                </span>
                <span className="font-mono text-xs text-slate-500 capitalize">
                  {assignedActiveRide.status.replace('_', ' ')}
                </span>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {assignedActiveRide.originName} →{' '}
                  {assignedActiveRide.destName}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Passenger: <strong>{assignedActiveRide.riderName}</strong> ·{' '}
                  {assignedActiveRide.riderUniversity} ·{' '}
                  {assignedActiveRide.seatsBooked} seat(s)
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-xs flex justify-between font-mono">
                <span className="text-slate-600">
                  Fare: {formatNaira(assignedActiveRide.finalFareNgn)}
                </span>
                <span className="text-emerald-700">
                  GPS: {(assignedActiveRide.driverLat ?? assignedActiveRide.originLat).toFixed(3)},{' '}
                  {(assignedActiveRide.driverLng ?? assignedActiveRide.originLng).toFixed(3)}
                </span>
              </div>

              {/* Action Controls by Status */}
              {assignedActiveRide.status === 'accepted' && (
                <button
                  type="button"
                  onClick={() =>
                    updateRideProgress(assignedActiveRide, 'en_route')
                  }
                  className="w-full min-h-[44px] rounded-lg bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  Mark En Route to Campus Gate
                </button>
              )}

              {(assignedActiveRide.status === 'accepted' ||
                assignedActiveRide.status === 'en_route') && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Verify Student 4-Digit Boarding PIN
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Enter PIN (e.g. 4821)"
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyPinAndStart}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap cursor-pointer"
                    >
                      Start Trip
                    </button>
                  </div>
                </div>
              )}

              {assignedActiveRide.status === 'in_progress' && (
                <button
                  type="button"
                  onClick={() =>
                    updateRideProgress(
                      assignedActiveRide,
                      'completed',
                      assignedActiveRide.destLat,
                      assignedActiveRide.destLng
                    )
                  }
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Complete Arrival & Release Payout
                </button>
              )}

              {/* Live GPS Streamers */}
              <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleBroadcastDeviceGPS}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Navigation className="h-3.5 w-3.5 text-emerald-600" />
                  Send Device GPS
                </button>
                <button
                  type="button"
                  onClick={handleSimulateRouteStep}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5 text-emerald-600" />
                  Advance Highway GPS
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Available Ride Requests ({driverQueueRides.length})
                </h2>
              </div>

              <div className="divide-y divide-slate-100">
                {driverQueueRides.map((ride) => (
                  <div key={ride.id} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {ride.originName} → {ride.destName}
                        </p>
                        <p className="text-xs text-slate-600">
                          {ride.riderName} · {ride.seatsBooked} seat(s) ·{' '}
                          {VEHICLE_TIERS[ride.vehicleType]?.shortLabel}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-emerald-700 shrink-0">
                        {formatNaira(ride.finalFareNgn)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!myDriverProfile.isApproved}
                      onClick={() => acceptRideAsDriver(ride)}
                      className="w-full min-h-[40px] rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                    >
                      Accept Interstate Trip
                    </button>
                  </div>
                ))}
                {driverQueueRides.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No open student ride requests at this moment. Keep duty
                    online to receive incoming bookings.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Driver Navigation Map */}
        <div className="lg:col-span-7">
          <LiveRouteMap
            origin={
              assignedActiveRide
                ? {
                    lat: assignedActiveRide.originLat,
                    lng: assignedActiveRide.originLng,
                    label: assignedActiveRide.originName,
                  }
                : {
                    lat: myDriverProfile.currentLat,
                    lng: myDriverProfile.currentLng,
                    label: 'Your Fleet Position',
                  }
            }
            destination={
              assignedActiveRide
                ? {
                    lat: assignedActiveRide.destLat,
                    lng: assignedActiveRide.destLng,
                    label: assignedActiveRide.destName,
                  }
                : undefined
            }
            vehicles={
              assignedActiveRide &&
              typeof assignedActiveRide.driverLat === 'number' &&
              typeof assignedActiveRide.driverLng === 'number'
                ? [
                    {
                      id: assignedActiveRide.id,
                      label: `${myDriverProfile.plateNumber} (You)`,
                      subtitle: `Heading to ${assignedActiveRide.destName}`,
                      lat: assignedActiveRide.driverLat,
                      lng: assignedActiveRide.driverLng,
                      kind: 'active_ride',
                    },
                  ]
                : [
                    {
                      id: myDriverProfile.userId,
                      label: `${myDriverProfile.plateNumber} Standby`,
                      subtitle: myDriverProfile.vehicleModel,
                      lat: myDriverProfile.currentLat,
                      lng: myDriverProfile.currentLng,
                      kind: myDriverProfile.vehicleType,
                    },
                  ]
            }
            userLocation={userLocation}
            onRequestLocation={() => void requestGoogleLocation()}
            heightClass="h-[420px] md:h-[500px]"
          />
        </div>
      </div>
    </div>
  );
};
