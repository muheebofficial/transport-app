import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ShieldCheck,
  Users,
  Wallet,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_NIGERIAN_ROUTES,
  VEHICLE_TIERS,
} from '../data/nigerianRoutes';
import { STORY_MEDIA } from '../data/editorialContent';
import type { SiteRoute } from '../lib/router';
import { formatNaira, type VehicleType } from '../types/campusRide';
import { RevealBlock, StoryMediaFrame } from '../components/StoryMotion';

interface ServicesPageProps {
  onNavigate: (route: SiteRoute | string) => void;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  onNavigate,
  isSignedIn,
  onSignIn,
}) => {
  const [selectedRouteId, setSelectedRouteId] = useState(
    DEFAULT_NIGERIAN_ROUTES[0].id
  );
  const [vehicleType, setVehicleType] = useState<VehicleType>('luxury_hire');
  const [isVerifiedStudent, setIsVerifiedStudent] = useState(true);
  const [splitCount, setSplitCount] = useState(4);

  const activeRoute = useMemo(
    () =>
      DEFAULT_NIGERIAN_ROUTES.find((r) => r.id === selectedRouteId) ||
      DEFAULT_NIGERIAN_ROUTES[0],
    [selectedRouteId]
  );

  const baseFare =
    vehicleType === 'bus_18'
      ? activeRoute.busFareNgn
      : vehicleType === 'shared_sedan'
        ? activeRoute.shareFareNgn
        : activeRoute.luxuryFareNgn;

  const studentDiscount = isVerifiedStudent ? Math.round(baseFare * 0.15) : 0;
  const totalNet = baseFare - studentDiscount;
  const effectiveSplit =
    vehicleType === 'bus_18' ? 1 : Math.max(1, Math.min(4, splitCount));
  const perPersonCost = Math.round(totalNet / effectiveSplit);

  return (
    <div className="bg-slate-50">
      {/* Page Hero */}
      <section className="border-b border-slate-200 bg-white py-14 px-6">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="animate-hero-lift text-xs font-medium text-emerald-700">
              Fleet & Mobility Services · Nigeria Campus Network
            </p>
            <h1 className="animate-hero-lift text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] [text-wrap:balance]">
              Tailored transport classes from 18-seater coaches to private luxury SUVs
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Every service tier pairs vetted interstate captains with real-time
              Google Maps corridor telemetry, automated 15% student fare
              subsidies, and offline ticket resilience.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  isSignedIn ? onNavigate({ page: 'portal' }) : onSignIn()
                }
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                {isSignedIn ? 'Book in Transit Portal' : 'Sign In & Book Now'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'contact' })}
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Request Group Charter
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <StoryMediaFrame
              src={STORY_MEDIA.luxuryInterior}
              alt="Executive passenger cabin interior on CampusRide interstate corridor"
              captionKicker="Comfort Standard · All Fleet Tiers"
              captionTitle="Guaranteed seat allocation, HVAC cooling & luggage bay space"
              aspectClass="aspect-[16/10]"
            />
          </div>
        </div>
      </section>

      {/* Detailed Vehicle Class Breakdown */}
      <section className="py-16 px-6">
        <div className="mx-auto max-w-7xl space-y-8">
          <RevealBlock>
            <div className="max-w-2xl">
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                01. Core Vehicle Service Classes
              </h2>
              <p className="mt-2 text-sm md:text-base text-slate-600">
                Inspect capacity, onboard amenities, and security specifications for
                each vehicle class before choosing your route.
              </p>
            </div>
          </RevealBlock>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.values(VEHICLE_TIERS).map((tier, idx) => (
              <RevealBlock key={tier.type} delayMs={idx * 80}>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col h-full">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <img
                      src={tier.image}
                      alt={tier.label}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <p className="text-xs font-medium text-emerald-700">
                        {tier.capacityLabel}
                      </p>
                      <h3 className="mt-1 text-xl font-semibold text-slate-900">
                        {tier.label}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {tier.summary}
                      </p>
                      <ul className="mt-4 space-y-2 text-xs text-slate-700">
                        {tier.amenities.map((a) => (
                          <li key={a} className="flex items-center gap-2">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            <span>{a}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setVehicleType(tier.type);
                        document
                          .getElementById('fare-estimator')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200 transition-colors cursor-pointer"
                    >
                      Estimate {tier.shortLabel} Fare
                    </button>
                  </div>
                </div>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Fare & Split Calculator */}
      <section
        id="fare-estimator"
        className="border-y border-slate-200 bg-white py-16 px-6"
      >
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <RevealBlock direction="left" className="lg:col-span-5 space-y-4">
            <p className="text-xs font-medium text-emerald-700">
              02. Interactive Fare & Split Simulator
            </p>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Calculate exact Naira fares before departure
            </h2>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              See how the 15% verified student subsidy and peer-to-peer wallet
              splitting reduce your per-person travel cost across all 8 Nigerian
              university corridors.
            </p>
            <div className="space-y-3 pt-2 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <Wallet className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>
                  Funded Naira wallets settle instantaneously with zero motor-park
                  price negotiation.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Users className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>
                  Split executive SUVs up to 4 ways with fellow students heading to
                  the same campus.
                </span>
              </div>
            </div>
          </RevealBlock>

          <RevealBlock
            direction="right"
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-slate-50 p-6 md:p-8 space-y-6"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Calculator className="h-4 w-4 text-emerald-600" />
              <span>Corridor Tariff Breakdown</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Interstate Corridor
                </label>
                <select
                  value={selectedRouteId}
                  onChange={(e) => setSelectedRouteId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                >
                  {DEFAULT_NIGERIAN_ROUTES.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.code} · {rt.originCity} → {rt.destCity} ({rt.distanceKm} km)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Vehicle Service Tier
                </label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                >
                  <option value="bus_18">18-Seater Shuttle Bus</option>
                  <option value="shared_sedan">Budget Ride-Share Sedan</option>
                  <option value="luxury_hire">Private Luxury Car Hire</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVerifiedStudent}
                  onChange={(e) => setIsVerifiedStudent(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                <span className="text-xs font-medium text-slate-800">
                  Apply 15% Verified Matric ID Subsidy
                </span>
              </label>

              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-700">
                  Split Riders
                </span>
                {vehicleType === 'bus_18' ? (
                  <span className="text-xs text-slate-500">Per single seat</span>
                ) : (
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setSplitCount(num)}
                        className={`h-7 w-7 rounded-md text-xs font-semibold cursor-pointer ${
                          splitCount === num
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-slate-500">Base Fare</p>
                <p className="mt-1 text-base font-semibold font-mono text-slate-900 tabular-nums">
                  {formatNaira(baseFare)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Student Subsidy</p>
                <p className="mt-1 text-base font-semibold font-mono text-emerald-700 tabular-nums">
                  -{formatNaira(studentDiscount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Settlement</p>
                <p className="mt-1 text-base font-semibold font-mono text-slate-900 tabular-nums">
                  {formatNaira(totalNet)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Cost Per Rider</p>
                <p className="mt-1 text-xl font-bold font-mono text-emerald-700 tabular-nums">
                  {formatNaira(perPersonCost)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-500">
                {activeRoute.originCampus} → {activeRoute.destCampus} · Est.{' '}
                {Math.round(activeRoute.estimatedMinutes / 60)}h{' '}
                {activeRoute.estimatedMinutes % 60}m
              </p>
              <button
                type="button"
                onClick={() =>
                  isSignedIn ? onNavigate({ page: 'portal' }) : onSignIn()
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Lock This Route
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* Security & Offline Guarantee Strip */}
      <section className="py-16 px-6 bg-slate-50">
        <div className="mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-3 gap-6">
          <RevealBlock>
            <div className="rounded-xl border border-slate-200 bg-white p-6 h-full">
              <ShieldCheck className="h-6 w-6 text-emerald-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                PIN-Protected Manifest Boarding
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Every seat issues a unique 4-digit boarding PIN verified by the
                driver console before ignition, ensuring full manifest accuracy.
              </p>
            </div>
          </RevealBlock>
          <RevealBlock delayMs={80}>
            <div className="rounded-xl border border-slate-200 bg-white p-6 h-full">
              <Wallet className="h-6 w-6 text-emerald-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                Escrow Naira Wallet Protection
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Ride payments remain safely tracked in encrypted wallet ledgers
                with automated refunds on verified trip cancellations.
              </p>
            </div>
          </RevealBlock>
          <RevealBlock delayMs={160}>
            <div className="rounded-xl border border-slate-200 bg-white p-6 h-full">
              <WifiOff className="h-6 w-6 text-emerald-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                Low-Connectivity Offline Sync
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Active passes load offline and pending ride reservations queue
                securely in IndexedDB until cellular data restores.
              </p>
            </div>
          </RevealBlock>
        </div>
      </section>
    </div>
  );
};
