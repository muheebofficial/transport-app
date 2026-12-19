import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bus,
  CheckCircle2,
  CreditCard,
  MapPin,
  Navigation,
  Plus,
  QrCode,
  ShieldCheck,
  Split,
  Users,
  Wallet as WalletIcon,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  NIGERIAN_UNIVERSITIES,
  VEHICLE_TIERS,
} from '../data/nigerianRoutes';
import { useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  formatNaira,
  type PaymentMethod,
  type VehicleType,
} from '../types/campusRide';
import { LiveRouteMap, type MapVehiclePin } from './LiveRouteMap';

type StudentTab = 'book' | 'trips' | 'wallet' | 'verify';

export const StudentWorkspace: React.FC = () => {
  const {
    profile,
    wallet,
    walletTransactions,
    routes,
    myRides,
    allDrivers,
    fareSplits,
    outbox,
    locationStatus,
    userLocation,
    requestGoogleLocation,
    bookRide,
    cancelRide,
    topUpWallet,
    payFareSplit,
    submitStudentVerification,
    showToast,
  } = useApp();

  const isOnline = useOnlineStatus();
  const [tab, setTab] = useState<StudentTab>('book');
  const [selectedRouteId, setSelectedRouteId] = useState<string>(
    routes[0]?.id || 'rt_lag_ibd'
  );
  const [vehicleType, setVehicleType] = useState<VehicleType>('bus_18');
  const [seatsBooked, setSeatsBooked] = useState<number>(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wallet');
  const [splitEmailsRaw, setSplitEmailsRaw] = useState<string>('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [liveRouteStats, setLiveRouteStats] = useState<{
    distanceKm: number;
    durationMins: number;
  } | null>(null);

  // Wallet Top-Up form
  const [topUpAmount, setTopUpAmount] = useState<number>(10000);
  const [topUpMethod, setTopUpMethod] = useState<string>('Paystack Instant');
  const [topUpBusy, setTopUpBusy] = useState(false);

  // Verification form
  const [verUni, setVerUni] = useState(
    profile?.university || NIGERIAN_UNIVERSITIES[0]
  );
  const [verMatric, setVerMatric] = useState(profile?.matricNumber || '');
  const [verLevel, setVerLevel] = useState(profile?.academicLevel || '300 Level');
  const [verCampusEmail, setVerCampusEmail] = useState(
    profile?.campusEmail || ''
  );
  const [verBusy, setVerBusy] = useState(false);

  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) || routes[0],
    [routes, selectedRouteId]
  );

  const isVerified = profile?.verificationStatus === 'verified';

  const unitFare = selectedRoute
    ? vehicleType === 'bus_18'
      ? selectedRoute.busFareNgn
      : vehicleType === 'shared_sedan'
        ? selectedRoute.shareFareNgn
        : selectedRoute.luxuryFareNgn
    : 0;

  const effectiveSeats = vehicleType === 'luxury_hire' ? 1 : seatsBooked;
  const grossFare = unitFare * effectiveSeats;
  const studentDiscount = isVerified ? Math.round(grossFare * 0.15) : 0;
  const finalFare = Math.max(500, grossFare - studentDiscount);

  const splitPeerList = useMemo(
    () =>
      splitEmailsRaw
        .split(',')
        .map((e) => e.trim())
        .filter((e) => e.includes('@'))
        .slice(0, 3),
    [splitEmailsRaw]
  );

  const splitDivisor =
    paymentMethod === 'split_wallet' ? splitPeerList.length + 1 : 1;
  const myUpfrontShare = Math.ceil(finalFare / splitDivisor);

  const activeTrip = useMemo(
    () =>
      myRides.find(
        (r) =>
          r.status === 'requested' ||
          r.status === 'accepted' ||
          r.status === 'en_route' ||
          r.status === 'in_progress'
      ) || null,
    [myRides]
  );

  const mapVehicles = useMemo<MapVehiclePin[]>(() => {
    const pins: MapVehiclePin[] = allDrivers
      .filter((d) => d.isOnline && d.isApproved)
      .map((d) => ({
        id: d.id || d.userId,
        label: `${d.plateNumber} · ${VEHICLE_TIERS[d.vehicleType]?.shortLabel || 'Fleet'}`,
        subtitle: `${d.displayName} · ${d.vehicleModel}`,
        lat: d.currentLat,
        lng: d.currentLng,
        kind: d.vehicleType,
      }));

    if (
      activeTrip &&
      typeof activeTrip.driverLat === 'number' &&
      typeof activeTrip.driverLng === 'number'
    ) {
      pins.push({
        id: `active_${activeTrip.id}`,
        label: `Your Ride · ${activeTrip.vehiclePlate || 'Assigned'}`,
        subtitle: `${activeTrip.originName} -> ${activeTrip.destName}`,
        lat: activeTrip.driverLat,
        lng: activeTrip.driverLng,
        kind: 'active_ride',
      });
    }
    return pins;
  }, [allDrivers, activeTrip]);

  const pendingIncomingSplits = useMemo(
    () =>
      fareSplits.filter(
        (s) =>
          s.status === 'pending' &&
          s.participantEmail.toLowerCase() ===
            (profile?.email || '').toLowerCase()
      ),
    [fareSplits, profile?.email]
  );

  const handleBookRide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoute) return;
    if (locationStatus !== 'granted') {
      const granted = await requestGoogleLocation();
      if (!granted) {
        showToast(
          'error',
          'Google Location must be enabled to confirm campus pickup dispatch.'
        );
        return;
      }
    }
    setBookingBusy(true);
    try {
      const created = await bookRide({
        route: selectedRoute,
        vehicleType,
        seatsBooked: effectiveSeats,
        paymentMethod,
        splitEmails: splitPeerList,
      });
      if (created || !isOnline) {
        setTab('trips');
      }
    } finally {
      setBookingBusy(false);
    }
  };

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setTopUpBusy(true);
    try {
      await topUpWallet(topUpAmount, topUpMethod);
    } finally {
      setTopUpBusy(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verMatric.trim().length < 4) {
      showToast('error', 'Enter a valid university matriculation number.');
      return;
    }
    setVerBusy(true);
    try {
      await submitStudentVerification({
        university: verUni,
        matricNumber: verMatric,
        academicLevel: verLevel,
        campusEmail: verCampusEmail,
      });
    } finally {
      setVerBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 pb-24 md:pb-10 space-y-6">
      {/* Sub-Toolbar & Segmented Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
            Student Interstate Transit
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            {profile?.university || 'Select university'} ·{' '}
            {profile?.verificationStatus === 'verified'
              ? 'Verified Student (15% subsidy active)'
              : profile?.verificationStatus === 'pending'
                ? 'ID verification pending review'
                : 'Unverified ID — verify for 15% student discount'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 self-start">
          {(
            [
              { id: 'book', label: 'Book & Live Map' },
              {
                id: 'trips',
                label: `Trips${activeTrip ? ' (1 Active)' : ''}`,
              },
              {
                id: 'wallet',
                label: `Wallet · ${formatNaira(wallet?.balanceNgn ?? 0)}`,
              },
              { id: 'verify', label: 'Student ID' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

      {/* Pending Incoming Fare Splits Alert */}
      {pendingIncomingSplits.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Split className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-950">
                {pendingIncomingSplits.length} pending fare split request
                {pendingIncomingSplits.length > 1 ? 's' : ''}
              </p>
              <p className="text-xs text-amber-800">
                {pendingIncomingSplits[0].creatorName} invited you to split an
                interstate trip ({formatNaira(pendingIncomingSplits[0].amountNgn)}).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab('wallet')}
            className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Review & Pay Share
          </button>
        </div>
      )}

      {/* TAB 1: BOOKING & LIVE ROUTE MAP */}
      {tab === 'book' && selectedRoute && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Booking Form Column */}
          <form
            onSubmit={handleBookRide}
            className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                01. Choose Interstate Corridor
              </h2>
              <select
                value={selectedRoute.id}
                onChange={(e) => {
                  setSelectedRouteId(e.target.value);
                  setLiveRouteStats(null);
                }}
                className="mt-2 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                {routes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.code} — {rt.originCampus} → {rt.destCampus}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-500 font-mono">
                {selectedRoute.originCity} to {selectedRoute.destCity} ·{' '}
                {liveRouteStats?.distanceKm ?? selectedRoute.distanceKm} km · ~
                {Math.round(
                  (liveRouteStats?.durationMins ??
                    selectedRoute.estimatedMinutes) / 60
                )}
                h{' '}
                {(liveRouteStats?.durationMins ??
                  selectedRoute.estimatedMinutes) % 60}
                m
              </p>
            </div>

            <div>
              <h2 className="text-base font-semibold text-slate-900">
                02. Select Vehicle Service Class
              </h2>
              <div className="mt-2.5 space-y-2.5">
                {(Object.keys(VEHICLE_TIERS) as VehicleType[]).map((type) => {
                  const meta = VEHICLE_TIERS[type];
                  const price =
                    type === 'bus_18'
                      ? selectedRoute.busFareNgn
                      : type === 'shared_sedan'
                        ? selectedRoute.shareFareNgn
                        : selectedRoute.luxuryFareNgn;
                  const active = vehicleType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setVehicleType(type);
                        if (type === 'luxury_hire') setSeatsBooked(1);
                      }}
                      className={`w-full flex items-center gap-3.5 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <img
                        src={meta.image}
                        alt={meta.label}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="h-14 w-20 rounded-lg object-cover shrink-0 bg-slate-200"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {meta.shortLabel}
                          </span>
                          <span className="font-mono text-sm font-bold text-slate-900 shrink-0">
                            {formatNaira(price)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 truncate">
                          {meta.capacityLabel} · {meta.amenities[0]}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {vehicleType !== 'luxury_hire' && (
              <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Seats Required
                  </p>
                  <p className="text-xs text-slate-500">
                    Book up to {vehicleType === 'bus_18' ? 6 : 3} seats together
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSeatsBooked((s) => Math.max(1, s - 1))}
                    className="h-10 w-10 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-mono text-sm font-semibold">
                    {seatsBooked}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSeatsBooked((s) =>
                        Math.min(vehicleType === 'bus_18' ? 6 : 3, s + 1)
                      )
                    }
                    className="h-10 w-10 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-sm font-medium text-slate-900">
                Payment & Fare Splitting
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'wallet', label: 'Wallet' },
                    { id: 'split_wallet', label: 'Split Fare' },
                    { id: 'cash_terminal', label: 'Terminal' },
                  ] as const
                ).map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`min-h-[42px] rounded-lg border px-2 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      paymentMethod === pm.id
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'split_wallet' && (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Coursemate Emails (comma-separated, max 3)
                  </label>
                  <input
                    type="text"
                    value={splitEmailsRaw}
                    onChange={(e) => setSplitEmailsRaw(e.target.value)}
                    placeholder="ada@unilag.edu.ng, musa@gmail.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Your share today:{' '}
                    <strong className="font-mono text-slate-900">
                      {formatNaira(myUpfrontShare)}
                    </strong>{' '}
                    ({splitDivisor} way split)
                  </p>
                </div>
              )}
            </div>

            {/* Fare Summary */}
            <div className="rounded-xl bg-slate-50 p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>
                  Base Fare ({effectiveSeats} × {formatNaira(unitFare)})
                </span>
                <span className="font-mono">{formatNaira(grossFare)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Verified Student Subsidy (15%)</span>
                <span className="font-mono">
                  -{formatNaira(studentDiscount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Total Trip Fare</span>
                <span className="font-mono">{formatNaira(finalFare)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={bookingBusy}
              className="w-full min-h-[46px] rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {bookingBusy
                ? 'Confirming Dispatch...'
                : !isOnline
                  ? `Queue Offline Booking · ${formatNaira(myUpfrontShare)}`
                  : paymentMethod === 'cash_terminal'
                    ? `Reserve Seat · Pay ${formatNaira(finalFare)} at Park`
                    : `Confirm & Pay ${formatNaira(myUpfrontShare)}`}
            </button>
          </form>

          {/* Live Map & Active Fleet Column */}
          <div className="lg:col-span-7 space-y-4">
            <LiveRouteMap
              origin={{
                lat: selectedRoute.originLat,
                lng: selectedRoute.originLng,
                label: selectedRoute.originCampus,
              }}
              destination={{
                lat: selectedRoute.destLat,
                lng: selectedRoute.destLng,
                label: selectedRoute.destCampus,
              }}
              vehicles={mapVehicles}
              userLocation={userLocation}
              onRequestLocation={() => void requestGoogleLocation()}
              heightClass="h-[380px] md:h-[480px]"
              onRouteMetrics={setLiveRouteStats}
            />

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Live Fleet Along Nigerian Corridors
                </h3>
                <span className="font-mono text-xs text-slate-500">
                  {allDrivers.filter((d) => d.isOnline).length} units online
                </span>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {allDrivers.slice(0, 4).map((drv) => (
                  <div
                    key={drv.id || drv.userId}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {drv.displayName} · {drv.vehicleModel}
                      </p>
                      <p className="text-slate-500 font-mono">
                        {drv.plateNumber} · {drv.capacity} seats · ★{' '}
                        {drv.rating.toFixed(1)}
                      </p>
                    </div>
                    <span
                      className={`font-medium shrink-0 ${
                        drv.isOnline ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {drv.isOnline ? 'GPS Active' : 'Offline'}
                    </span>
                  </div>
                ))}
                {allDrivers.length === 0 && (
                  <p className="py-4 text-xs text-slate-500">
                    Waiting for online drivers on this corridor. Your booking
                    enters the instant dispatch queue.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ACTIVE TRIPS, LIVE GPS TRACKING & OFFLINE BOARDING PASS */}
      {tab === 'trips' && (
        <div className="space-y-6">
          {outbox.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
                <WifiOff className="h-4 w-4" />
                Offline Queued Bookings ({outbox.length})
              </div>
              <p className="mt-1 text-xs text-amber-800">
                Saved locally on your device. These will automatically dispatch
                to Firestore as soon as mobile data returns.
              </p>
              <div className="mt-3 space-y-2">
                {outbox.map((item) => (
                  <div
                    key={item.localId}
                    className="rounded-lg bg-white border border-amber-200 px-3 py-2 text-xs flex justify-between"
                  >
                    <span className="font-medium text-slate-900">
                      {item.originName} → {item.destName}
                    </span>
                    <span className="font-mono text-slate-700">
                      {formatNaira(item.finalFareNgn)} · Queued
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTrip ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-emerald-700">
                      Digital Boarding Pass · Cached Offline
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">
                      {activeTrip.originName} → {activeTrip.destName}
                    </h2>
                  </div>
                  <QrCode className="h-8 w-8 text-slate-800 shrink-0" />
                </div>

                <div className="rounded-xl bg-slate-900 text-white p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">
                      4-Digit Boarding PIN
                    </p>
                    <p className="mt-1 font-mono text-3xl font-bold tracking-widest">
                      {activeTrip.boardingPin}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Trip Status</p>
                    <p className="mt-1 text-sm font-semibold text-emerald-400 capitalize">
                      {activeTrip.status.replace('_', ' ')}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Vehicle Class</span>
                    <span className="font-medium text-slate-900">
                      {VEHICLE_TIERS[activeTrip.vehicleType]?.label}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Assigned Driver</span>
                    <span className="font-medium text-slate-900">
                      {activeTrip.driverName || 'Awaiting Driver Acceptance'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Plate Number</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {activeTrip.vehiclePlate || 'Pending'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Seats / Total Fare</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {activeTrip.seatsBooked} ·{' '}
                      {formatNaira(activeTrip.finalFareNgn)}
                    </span>
                  </div>
                  {typeof activeTrip.driverLat === 'number' && (
                    <div className="flex justify-between py-1.5">
                      <span className="text-slate-500">Live Driver GPS</span>
                      <span className="font-mono text-emerald-700">
                        {activeTrip.driverLat.toFixed(4)},{' '}
                        {activeTrip.driverLng?.toFixed(4)}
                      </span>
                    </div>
                  )}
                </div>

                {activeTrip.status === 'requested' && (
                  <button
                    type="button"
                    onClick={() => cancelRide(activeTrip.id)}
                    className="w-full min-h-[42px] rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    Cancel Ride Request
                  </button>
                )}
              </div>

              <div className="lg:col-span-7">
                <LiveRouteMap
                  origin={{
                    lat: activeTrip.originLat,
                    lng: activeTrip.originLng,
                    label: activeTrip.originName,
                  }}
                  destination={{
                    lat: activeTrip.destLat,
                    lng: activeTrip.destLng,
                    label: activeTrip.destName,
                  }}
                  vehicles={
                    typeof activeTrip.driverLat === 'number' &&
                    typeof activeTrip.driverLng === 'number'
                      ? [
                          {
                            id: activeTrip.id,
                            label: `${activeTrip.vehiclePlate || 'Driver'} Live`,
                            subtitle: `${activeTrip.driverName || 'Driver'} en route`,
                            lat: activeTrip.driverLat,
                            lng: activeTrip.driverLng,
                            kind: 'active_ride',
                          },
                        ]
                      : []
                  }
                  userLocation={userLocation}
                  onRequestLocation={() => void requestGoogleLocation()}
                  heightClass="h-[380px] md:h-[440px]"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <Bus className="h-8 w-8 text-slate-400 mx-auto" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                No active interstate trip right now
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Book an 18-seater campus shuttle, ride-share, or luxury charter
                to track your driver live.
              </p>
              <button
                type="button"
                onClick={() => setTab('book')}
                className="mt-4 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Book a Route
              </button>
            </div>
          )}

          {/* Trip History Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Recent Bookings ({myRides.length})
              </h3>
              <span className="text-xs text-slate-500">
                Saved for offline viewing
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Corridor</th>
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-4">PIN</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Fare</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {myRides.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {r.originName} → {r.destName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {VEHICLE_TIERS[r.vehicleType]?.shortLabel}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-800">
                        {r.boardingPin}
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-700">
                        {r.status.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900">
                        {formatNaira(r.finalFareNgn)}
                      </td>
                    </tr>
                  ))}
                  {myRides.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-6 px-4 text-center text-slate-500"
                      >
                        No ride history yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WALLET & FARE SPLITTING */}
      {tab === 'wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-slate-900 text-white p-6">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  CampusRide Naira Wallet
                </p>
                <WalletIcon className="h-5 w-5 text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-3xl font-bold tracking-tight">
                {formatNaira(wallet?.balanceNgn ?? 0)}
              </p>
              <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-slate-400">Total Funded</p>
                  <p className="mt-0.5 font-mono font-semibold">
                    {formatNaira(wallet?.totalFundedNgn ?? 0)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Total Spent</p>
                  <p className="mt-0.5 font-mono font-semibold">
                    {formatNaira(wallet?.totalSpentNgn ?? 0)}
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleTopUp}
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h3 className="text-base font-semibold text-slate-900">
                Top Up Wallet
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {[3000, 5000, 15000, 50000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopUpAmount(amt)}
                    className={`min-h-[40px] rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                      topUpAmount === amt
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {formatNaira(amt)}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Custom Amount (₦)
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={2000000}
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Funding Channel
                  </label>
                  <select
                    value={topUpMethod}
                    onChange={(e) => setTopUpMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="Paystack Instant">Paystack Instant</option>
                    <option value="NIP Bank Transfer">NIP Bank Transfer</option>
                    <option value="USSD *737#">USSD Bank Code</option>
                    <option value="Debit Card (Verve/Visa)">
                      Debit Card (Verve/Visa)
                    </option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={topUpBusy || !isOnline}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {topUpBusy
                  ? 'Processing Funding...'
                  : `Add ${formatNaira(topUpAmount)} to Wallet`}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-6">
            {/* Fare Split Requests */}
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">
                  Shared Fare Splits
                </h3>
                <span className="text-xs text-slate-500">
                  {fareSplits.length} total
                </span>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {fareSplits.map((sp) => {
                  const isInviteForMe =
                    sp.participantEmail.toLowerCase() ===
                    (profile?.email || '').toLowerCase();
                  return (
                    <div
                      key={sp.id}
                      className="py-3 flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {isInviteForMe
                            ? `From ${sp.creatorName}`
                            : `To ${sp.participantEmail}`}
                        </p>
                        <p className="text-slate-500 font-mono">
                          Ride {sp.rideId.slice(-6).toUpperCase()} · Status:{' '}
                          {sp.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-slate-900">
                          {formatNaira(sp.amountNgn)}
                        </span>
                        {isInviteForMe && sp.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => payFareSplit(sp)}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            Pay Share
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {fareSplits.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No fare splits yet. Select &ldquo;Split Fare&rdquo; when
                    booking to divide a ride with coursemates.
                  </p>
                )}
              </div>
            </div>

            {/* Wallet Ledger */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Wallet Transaction Ledger
                </h3>
                <CreditCard className="h-4 w-4 text-slate-400" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {walletTransactions.map((tx) => (
                      <tr key={tx.id || tx.reference}>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {tx.reference}
                        </td>
                        <td className="py-3 px-4 text-slate-900 font-medium">
                          {tx.description}
                        </td>
                        <td className="py-3 px-4 capitalize text-slate-600">
                          {tx.type.replace('_', ' ')}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-semibold ${
                            tx.type === 'topup' || tx.type === 'refund'
                              ? 'text-emerald-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {tx.type === 'topup' || tx.type === 'refund'
                            ? '+'
                            : '-'}
                          {formatNaira(tx.amountNgn)}
                        </td>
                      </tr>
                    ))}
                    {walletTransactions.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-6 px-4 text-center text-slate-500"
                        >
                          Fund your wallet to start booking rides.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STUDENT ID VERIFICATION */}
      {tab === 'verify' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleVerifySubmit}
            className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Student ID Verification Center
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Verified students receive an automatic 15% fare subsidy on
                  all interstate corridors and priority ride-share matching.
                </p>
              </div>
              {profile?.verificationStatus === 'verified' ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 shrink-0">
                  <CheckCircle2 className="h-4 w-4" />
                  Verified
                </span>
              ) : profile?.verificationStatus === 'rejected' ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 shrink-0">
                  <XCircle className="h-4 w-4" />
                  Needs Resubmission
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 shrink-0">
                  <AlertCircle className="h-4 w-4" />
                  {profile?.verificationStatus === 'pending'
                    ? 'Pending Officer Review'
                    : 'Unverified'}
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                University / Institution
              </label>
              <select
                value={verUni}
                onChange={(e) => setVerUni(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {NIGERIAN_UNIVERSITIES.map((uni) => (
                  <option key={uni} value={uni}>
                    {uni}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Matriculation Number
                </label>
                <input
                  type="text"
                  required
                  value={verMatric}
                  onChange={(e) => setVerMatric(e.target.value)}
                  placeholder="e.g. 200401045"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Level
                </label>
                <select
                  value={verLevel}
                  onChange={(e) => setVerLevel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  <option value="100 Level">100 Level</option>
                  <option value="200 Level">200 Level</option>
                  <option value="300 Level">300 Level</option>
                  <option value="400 Level">400 Level</option>
                  <option value="500 Level">500 Level</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Official University Email (.edu.ng)
              </label>
              <input
                type="email"
                value={verCampusEmail}
                onChange={(e) => setVerCampusEmail(e.target.value)}
                placeholder="name@student.unilag.edu.ng"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={verBusy}
              className="min-h-[44px] rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {verBusy
                ? 'Submitting...'
                : 'Submit Student ID for Verification'}
            </button>
          </form>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h3 className="text-base font-semibold text-slate-900">
                Verification Benefits
              </h3>
            </div>
            <ul className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <Users className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Automatic 15% student discount on 18-seater shuttle buses and
                  shared interstate sedans.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Navigation className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Access to campus-gate pickup bays inside university premises
                  with verified student peers.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Emergency guardian SOS GPS link shared automatically when
                  boarding interstate trips.
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Mobile Thumb-Zone Bottom Tab Bar (<15% viewport height) */}
      <nav
        aria-label="Student mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 h-16 border-t border-slate-200 bg-white/95 backdrop-blur-md"
      >
        {(
          [
            { id: 'book', label: 'Book', icon: MapPin },
            { id: 'trips', label: 'Trips', icon: Bus },
            { id: 'wallet', label: 'Wallet', icon: WalletIcon },
            { id: 'verify', label: 'ID Card', icon: ShieldCheck },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] ${
                active ? 'text-emerald-700 font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="mt-1 text-[10px] tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
