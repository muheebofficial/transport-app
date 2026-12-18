import React from 'react';
import {
  ArrowRight,
  Award,
  Clock,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { CAMPUS_HUBS, STORY_MEDIA } from '../data/editorialContent';
import type { SiteRoute } from '../lib/router';
import { RevealBlock, StoryMediaFrame } from '../components/StoryMotion';

interface AboutPageProps {
  onNavigate: (route: SiteRoute | string) => void;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
}

const MILESTONES = [
  {
    year: 'Phase 01 · Lagos–Ibadan Pilot',
    title: 'Replacing unpredictable motor parks with campus gate bays',
    detail:
      'Launched verified terminal pickups between UNILAG Akoka and UI Main Gate using pre-inspected 18-seater air-conditioned coaches.',
  },
  {
    year: 'Phase 02 · Security & PIN Protocol',
    title: 'Cryptographic 4-digit boarding & live GPS corridor lock',
    detail:
      'Introduced driver-verified boarding PINs, matriculation verification subsidies, and live corridor telemetry monitored by CampusRide operations.',
  },
  {
    year: 'Phase 03 · Wallet Splitting & Luxury Tier',
    title: 'Executive SUVs accessible through coursemate fare splits',
    detail:
      'Built an integrated Naira wallet enabling four students to share private executive vehicles cleanly with zero awkward bank transfers.',
  },
  {
    year: 'Phase 04 · 12-Campus Offline Network',
    title: 'PWA offline boarding resilience across 8 Nigerian corridors',
    detail:
      'Deployed persistent offline ticket storage and queued trip reservations so students stay protected even when cellular signal drops en route.',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({
  onNavigate,
  isSignedIn,
  onSignIn,
}) => {
  return (
    <div className="bg-slate-50">
      {/* Editorial Story Hero */}
      <section className="border-b border-slate-200 bg-white py-14 px-6">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="animate-hero-lift text-xs font-medium text-emerald-700">
              About CampusRide Nigeria · Safety Engineering & Student Dignity
            </p>
            <h1 className="animate-hero-lift text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] [text-wrap:balance]">
              Built so no Nigerian student dreads an interstate semester trip
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              We started CampusRide after watching brilliant students spend hours
              in chaotic roadside parks, overpay during resumption rushes, and
              travel without transparent vehicle verification. Today our network
              links 12 major campuses with disciplined safety, executive comfort,
              and financial fairness.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  isSignedIn ? onNavigate({ page: 'portal' }) : onSignIn()
                }
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                {isSignedIn ? 'Open Transit Portal' : 'Join CampusRide'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'contact' })}
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Partner With Us
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <StoryMediaFrame
              src={STORY_MEDIA.blogCorridor}
              alt="Students preparing at a shaded modern Nigerian university transit pavilion"
              captionKicker="Campus Terminal Architecture"
              captionTitle="Orderly departures directly inside verified campus transit hubs"
              aspectClass="aspect-[16/10]"
            />
          </div>
        </div>
      </section>

      {/* Mission Pillars */}
      <section className="py-16 px-6">
        <div className="mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-3 gap-6">
          <RevealBlock>
            <div className="rounded-xl border border-slate-200 bg-white p-6 h-full">
              <ShieldCheck className="h-6 w-6 text-emerald-600" />
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                01. Multi-Tier Operations Oversight
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Dedicated Verification Officers audit student matriculation IDs,
                Fleet Ops track live highway units, and Finance Auditors guard
                Naira ledger integrity with immutable audit trails.
              </p>
            </div>
          </RevealBlock>
          <RevealBlock delayMs={80}>
            <div className="rounded-xl border border-slate-200 bg-white p-6 h-full">
              <Award className="h-6 w-6 text-emerald-600" />
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                02. Dignity for Partner Captains
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Safe roads require respected drivers. Captains retain 85% of
                settled trip earnings, receive structured pickup manifests, and
                enjoy prompt wallet payouts upon completion.
              </p>
            </div>
          </RevealBlock>
          <RevealBlock delayMs={160}>
            <div className="rounded-xl border border-slate-200 bg-white p-6 h-full">
              <Users className="h-6 w-6 text-emerald-600" />
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                03. Built for Campus Communities
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                From freshers navigating their first interstate trip to final-year
                groups chartering SUVs home after exams, every workflow respects
                student budgets and time.
              </p>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* Evolution Timeline */}
      <section className="border-y border-slate-200 bg-white py-16 px-6">
        <div className="mx-auto max-w-7xl">
          <RevealBlock>
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-emerald-700">
                Our Evolution
              </p>
              <h2 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                Engineering trustworthy interstate mobility across Nigeria
              </h2>
            </div>
          </RevealBlock>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {MILESTONES.map((m, idx) => (
              <RevealBlock key={m.year} delayMs={idx * 80}>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 h-full">
                  <p className="font-mono text-xs font-semibold text-emerald-700">
                    {m.year}
                  </p>
                  <h3 className="mt-2 text-base font-semibold text-slate-900">
                    {m.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {m.detail}
                  </p>
                </div>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* Campus Terminal Directory */}
      <section className="py-16 px-6 bg-slate-50">
        <div className="mx-auto max-w-7xl">
          <RevealBlock>
            <div className="max-w-2xl">
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                Regional university terminal hubs
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Physical campus pickup pavilions staffed during peak semester
                arrivals and holiday departures.
              </p>
            </div>
          </RevealBlock>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {CAMPUS_HUBS.map((hub, idx) => (
              <RevealBlock key={hub.id} delayMs={idx * 70}>
                <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-emerald-700">
                      {hub.cityState}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900">
                      {hub.university}
                    </h3>
                    <p className="mt-1 text-sm text-slate-700 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      {hub.terminalName}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {hub.dispatchHours}
                    </span>
                    <span className="font-mono text-emerald-700 font-medium">
                      {hub.corridorsServed.join(' · ')}
                    </span>
                  </div>
                </div>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
