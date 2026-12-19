import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wallet,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_NIGERIAN_ROUTES,
  VEHICLE_TIERS,
} from '../data/nigerianRoutes';
import {
  STORY_MEDIA,
  loadAllBlogPosts,
} from '../data/editorialContent';
import type { SiteRoute } from '../lib/router';
import { formatNaira } from '../types/campusRide';
import { ReviewsSection } from '../components/ReviewsSection';
import { TrustedPartnersStrip } from '../components/TrustedPartnersStrip';
import {
  MotionMetricCard,
  RevealBlock,
  StoryMediaFrame,
} from '../components/StoryMotion';

// Three.js (~0.7 MB) lives in its own chunk and is only fetched for the hero.
const Hero3DFleetScene = lazy(() =>
  import('../components/Hero3DFleetScene').then((m) => ({
    default: m.Hero3DFleetScene,
  }))
);

// Same dark backdrop + headline scrim the live scene uses, so nothing jumps
// when the 3D canvas takes over.
const HeroScenePlaceholder: React.FC = () => (
  <div className="relative h-full w-full overflow-hidden bg-slate-950">
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/88 via-slate-950/38 to-transparent" />
  </div>
);

// Paint the headline first, then start the heavy 3D work when the browser is idle.
function useAfterFirstPaint(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | undefined;
    let timerId: number | undefined;
    const raf = requestAnimationFrame(() => {
      if (w.requestIdleCallback) {
        idleId = w.requestIdleCallback(() => setReady(true), { timeout: 900 });
      } else {
        timerId = window.setTimeout(() => setReady(true), 120);
      }
    });
    return () => {
      cancelAnimationFrame(raf);
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, []);
  return ready;
}

interface HomePageProps {
  onNavigate: (route: SiteRoute | string) => void;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
  signingIn: boolean;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  isSignedIn,
  onSignIn,
  signingIn,
}) => {
  const recentPosts = loadAllBlogPosts().slice(0, 3);
  const sceneReady = useAfterFirstPaint();

  const handlePrimaryCta = () => {
    if (isSignedIn) {
      onNavigate({ page: 'portal' });
    } else {
      onSignIn();
    }
  };

  return (
    <div>
      {/* 1. Interactive 3D Hero Section: Moving Luxury SUV, Executive Sedan & Twin 18-Seater Shuttle Buses */}
      <section className="relative min-h-[580px] lg:min-h-[650px] w-full overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0">
          {sceneReady ? (
            <Suspense fallback={<HeroScenePlaceholder />}>
              <Hero3DFleetScene />
            </Suspense>
          ) : (
            <HeroScenePlaceholder />
          )}
        </div>

        {/* Unobstructed left editorial overlay keeping center/right convoy showcase clearly visible */}
        <div className="relative z-10 mx-auto flex min-h-[580px] lg:min-h-[650px] max-w-7xl items-center px-6 py-16 pointer-events-none">
          <div className="max-w-xl pointer-events-auto pb-16 md:pb-10">
            <p
              className="animate-hero-lift text-xs font-medium text-emerald-300 tracking-wide"
              style={{ animationDelay: '40ms' }}
            >
              Nigeria Interstate Campus Fleet · Live 3D Convoy Simulation
            </p>
            <h1
              className="animate-hero-lift mt-3 text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-white leading-[1.08] [text-wrap:balance]"
              style={{ animationDelay: '130ms' }}
            >
              Safe journeys, quiet luxury, verified to every campus gate.
            </h1>
            <p
              className="animate-hero-lift mt-5 text-base md:text-lg text-slate-200 leading-relaxed max-w-lg"
              style={{ animationDelay: '220ms' }}
            >
              Ride between UNILAG, UI, OAU, ABU Zaria, UNN, and UNIBEN inside
              18-seater executive coaches, peer ride-shares, or private luxury
              SUVs—protected by 4-digit PIN boarding and live GPS.
            </p>

            <div
              className="animate-hero-lift mt-8 flex flex-wrap items-center gap-3"
              style={{ animationDelay: '310ms' }}
            >
              <button
                type="button"
                onClick={handlePrimaryCta}
                disabled={signingIn}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isSignedIn
                  ? 'Launch Transit Portal'
                  : signingIn
                    ? 'Opening Sign-In...'
                    : 'Book Safe Ride'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ page: 'services' })}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-900/90 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Explore Services & Fares
              </button>
            </div>

            <div
              className="animate-hero-lift mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300"
              style={{ animationDelay: '390ms' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                PIN-Verified Boarding
              </span>
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="h-4 w-4 text-emerald-400" />
                Offline Highway Pass
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-emerald-400" />
                15% Matric ID Subsidy
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Trusted Transportation & Logistics Partners Strip (White Brand Marks) */}
      <TrustedPartnersStrip />

      {/* 3. Full-Width Quantitative Proof Strip */}
      <section className="mx-auto max-w-7xl px-6 pt-10 pb-12 relative z-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MotionMetricCard
            target={12}
            suffix=" Campuses"
            label="Connected Universities"
            sublabel="8 express interstate highway corridors"
          />
          <MotionMetricCard
            target={4200}
            prefix="₦"
            label="18-Seater Coach From"
            sublabel="Plus 15% verified student subsidy"
          />
          <MotionMetricCard
            target={4}
            suffix=" Riders"
            label="Wallet Fare Splitting"
            sublabel="Equal Naira splits on luxury & sedans"
          />
          <MotionMetricCard
            target={100}
            suffix="% PIN"
            label="Boarding Manifest Lock"
            sublabel="Zero unverified terminal pickups"
          />
        </div>
      </section>

      {/* 3. Visual Storytelling Chapters: Safe Journey, Comfort & Luxury, Security */}
      <section className="py-12 md:py-16 px-6 bg-slate-50">
        <div className="mx-auto max-w-7xl space-y-20">
          {/* Chapter 01 — Safe Journey */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <RevealBlock direction="left" className="lg:col-span-5 space-y-5">
              <p className="text-xs font-medium text-emerald-700">
                01. The Safe Journey Standard
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
                From roadside uncertainty to tracked campus-to-campus corridors
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Every semester departure starts inside verified university gate
                bays. Live Google Maps telemetry connects each moving 18-seater
                shuttle and executive vehicle directly to your family check-in
                link and our 24/7 fleet operations desk.
              </p>
              <div className="space-y-2.5 pt-2 text-sm text-slate-700">
                <p className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span>
                    Verified FRSC-licensed captains with mandatory pre-trip roadworthiness logs.
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span>
                    Daylight expressway departure schedules engineered for safe gate arrivals.
                  </span>
                </p>
              </div>
            </RevealBlock>

            <RevealBlock direction="right" className="lg:col-span-7">
              <StoryMediaFrame
                src={STORY_MEDIA.safetyHighway}
                alt="CampusRide executive luxury SUV and 18-seater shuttle bus cruising along a Nigerian expressway at sunrise"
                captionKicker="Chapter 01 · Highway Telemetry"
                captionTitle="Synchronized express departures across LAG-IBD, LAG-IFE & ABJ-ZAR"
              />
            </RevealBlock>
          </div>

          {/* Chapter 02 — Comfort & Luxury */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <RevealBlock
              direction="left"
              className="lg:col-span-7 order-2 lg:order-1"
            >
              <StoryMediaFrame
                src={STORY_MEDIA.luxuryInterior}
                alt="Quilted leather interior of an executive CampusRide SUV with sunlit Nigerian expressway view"
                captionKicker="Chapter 02 · Cabin Comfort & Luxury"
                captionTitle="Executive leather seating, independent climate vents & whisper-quiet insulation"
                aspectClass="aspect-[4/3]"
              />
            </RevealBlock>

            <RevealBlock
              direction="right"
              className="lg:col-span-5 order-1 lg:order-2 space-y-5"
            >
              <p className="text-xs font-medium text-emerald-700">
                02. Comfort & Executive Luxury
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
                Arrive rested and lecture-ready across five-hour interstate runs
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Choose the acoustic stillness of a Private Luxury Car Hire or the
                generous legroom of our strictly non-crowded 18-Seater Campus
                Shuttle Coaches. Dual-zone air conditioning, clean USB-C charging,
                and dedicated luggage space come standard.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'services' })}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  Compare all 3 vehicle classes & amenities
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </RevealBlock>
          </div>

          {/* Chapter 03 — Security & Offline Continuity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <RevealBlock direction="left" className="lg:col-span-5 space-y-5">
              <p className="text-xs font-medium text-emerald-700">
                03. Verified Security & Zero-Signal Ready
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
                Four-digit PIN boarding and offline passes built for real highways
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                No rider boards without matching their cryptographic 4-digit PIN
                on the captain&apos;s manifest. Even along low-signal highway stretches,
                your installed PWA caches boarding tickets offline and syncs queued
                bookings seamlessly once 4G returns.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <Lock className="h-4 w-4 text-emerald-600" />
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    PIN Handshake
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Driver verifies rider PIN before trip ignition
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <WifiOff className="h-4 w-4 text-emerald-600" />
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    Offline Ticket Cache
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Zero cellular bars required at park checkpoints
                  </p>
                </div>
              </div>
            </RevealBlock>

            <RevealBlock direction="right" className="lg:col-span-7">
              <StoryMediaFrame
                src={STORY_MEDIA.securityBoarding}
                alt="Uniformed CampusRide driver checking a student digital boarding pass beside a modern university shuttle"
                captionKicker="Chapter 03 · Verified Manifest Check-In"
                captionTitle="Identity-locked boarding inside UNILAG Akoka, UI Gate & UNIABUJA"
                aspectClass="aspect-[4/3]"
              />
            </RevealBlock>
          </div>
        </div>
      </section>

      {/* 4. Fleet Tiers Showcase */}
      <section className="border-t border-slate-200 bg-white py-16 px-6">
        <div className="mx-auto max-w-7xl">
          <RevealBlock>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-emerald-700">
                  Fleet Architecture
                </p>
                <h2 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  Three purpose-built travel classes for students and faculty
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'services' })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors self-start cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5 text-emerald-600" />
                Open Interactive Fare Calculator
              </button>
            </div>
          </RevealBlock>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.values(VEHICLE_TIERS).map((tier, idx) => (
              <RevealBlock key={tier.type} delayMs={idx * 90}>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 flex flex-col h-full group">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-200">
                    <img
                      src={tier.image}
                      alt={tier.label}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between bg-white">
                    <div>
                      <p className="text-xs font-medium text-emerald-700">
                        {tier.capacityLabel}
                      </p>
                      <h3 className="mt-1.5 text-lg font-semibold text-slate-900">
                        {tier.label}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {tier.summary}
                      </p>
                    </div>
                    <p className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500">
                      {tier.amenities.join(' · ')}
                    </p>
                  </div>
                </div>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Popular Interstate Corridors Snapshot */}
      <section className="py-14 px-6 bg-slate-50 border-t border-slate-200">
        <div className="mx-auto max-w-7xl">
          <RevealBlock>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                  Live interstate university corridors
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Transparent standard tariffs before your 15% verified student ID
                  subsidy or multi-rider split.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors self-start cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5" />
                {isSignedIn ? 'Book on Live Map' : 'Sign In to Book'}
              </button>
            </div>
          </RevealBlock>

          <RevealBlock delayMs={80}>
            <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3.5 px-4">Corridor</th>
                    <th className="py-3.5 px-4">Origin Terminal</th>
                    <th className="py-3.5 px-4">Destination Campus</th>
                    <th className="py-3.5 px-4 text-right">Distance</th>
                    <th className="py-3.5 px-4 text-right">18-Seater Bus</th>
                    <th className="py-3.5 px-4 text-right">Ride-Share</th>
                    <th className="py-3.5 px-4 text-right">Luxury Hire</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {DEFAULT_NIGERIAN_ROUTES.slice(0, 6).map((rt) => (
                    <tr key={rt.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-emerald-700">
                        {rt.code}
                      </td>
                      <td className="py-3 px-4 text-slate-900 font-medium">
                        {rt.originCampus}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {rt.destCampus}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {rt.distanceKm} km
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 tabular-nums">
                        {formatNaira(rt.busFareNgn)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                        {formatNaira(rt.shareFareNgn)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                        {formatNaira(rt.luxuryFareNgn)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* 6. Verified Student & Driver Reviews */}
      <ReviewsSection compact />

      {/* 7. Latest Editorial Stories from CampusRide Journal */}
      <section className="py-16 px-6 bg-white border-t border-slate-200">
        <div className="mx-auto max-w-7xl">
          <RevealBlock>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-emerald-700">
                  CampusRide Journal
                </p>
                <h2 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                  Dispatches on highway safety, cabins & student travel
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'blog' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer self-start"
              >
                Read all journal stories
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </RevealBlock>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentPosts.map((post, idx) => (
              <RevealBlock key={post.id} delayMs={idx * 90}>
                <article className="group h-full overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col">
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-slate-500">
                        {post.category} · {post.readMinutes} min read · {post.publishedAt}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold text-slate-900 leading-snug group-hover:text-emerald-700 transition-colors">
                        {post.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-3">
                        {post.excerpt}
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-700">
                        {post.authorName}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'blog', slug: post.slug })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        Read Article
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Final Storytelling Conversion Banner */}
      <section className="py-14 px-6 bg-slate-900 text-white">
        <RevealBlock direction="scale">
          <div className="mx-auto max-w-5xl text-center space-y-5">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Ready for your next semester departure?
            </p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight [text-wrap:balance]">
              Verify your Matric ID once and ride protected across Nigeria.
            </h2>
            <p className="text-sm md:text-base text-slate-300 max-w-2xl mx-auto">
              Whether booking a ₦4,200 shuttle seat, splitting a luxury SUV with
              coursemates, or driving as a vetted captain, your unified CampusRide
              portal connects every journey.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
              >
                {isSignedIn ? 'Open Your Portal' : 'Continue with Google'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'contact' })}
                className="rounded-lg border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Contact Dispatch Desk
              </button>
            </div>
          </div>
        </RevealBlock>
      </section>
    </div>
  );
};
