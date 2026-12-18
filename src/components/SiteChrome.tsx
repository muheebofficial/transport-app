import React, { useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import type { SiteRoute } from '../lib/router';
import { PWAInstallButton } from './PWAControls';

interface SiteHeaderProps {
  currentRoute: SiteRoute;
  onNavigate: (route: SiteRoute | string) => void;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
  signingIn: boolean;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  currentRoute,
  onNavigate,
  isSignedIn,
  onSignIn,
  signingIn,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; route: SiteRoute; page: SiteRoute['page'] }[] = [
    { label: 'Home', route: { page: 'home' }, page: 'home' },
    { label: 'Services', route: { page: 'services' }, page: 'services' },
    { label: 'About', route: { page: 'about' }, page: 'about' },
    { label: 'Blog', route: { page: 'blog' }, page: 'blog' },
    { label: 'Contact', route: { page: 'contact' }, page: 'contact' },
  ];

  const handleNav = (route: SiteRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
        {/* Zone 1: Single clean wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav({ page: 'home' });
          }}
          className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
        >
          CampusRide
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) => {
            const active = currentRoute.page === item.page;
            return (
              <a
                key={item.page}
                href={item.page === 'home' ? '/' : `/${item.page}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.route);
                }}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-emerald-700 font-semibold'
                    : 'hover:text-slate-900'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-emerald-600"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => handleNav({ page: 'portal' })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Portal
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'Connecting...' : 'Sign In'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <a
              key={item.page}
              href={item.page === 'home' ? '/' : `/${item.page}`}
              onClick={(e) => {
                e.preventDefault();
                handleNav(item.route);
              }}
              className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
                currentRoute.page === item.page
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
};

interface SiteFooterProps {
  onNavigate: (route: SiteRoute | string) => void;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  onNavigate,
  isSignedIn,
  onSignIn,
}) => {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'home' });
              }}
              className="inline-block text-xl font-bold tracking-tight text-slate-900 font-display"
            >
              CampusRide Nigeria
            </a>
            <p className="text-sm leading-relaxed text-slate-600 max-w-md">
              Interstate university mobility built for Nigerian students and vetted
              fleet captains. Combining 18-seater campus coaches, budget
              ride-shares, and executive luxury charters with 4-digit PIN boarding
              and Naira fare splitting.
            </p>
            <div className="pt-1">
              <PWAInstallButton />
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900">Website</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ page: 'home' });
                  }}
                  className="hover:text-emerald-700 transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="/services"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ page: 'services' });
                  }}
                  className="hover:text-emerald-700 transition-colors"
                >
                  Services & Fleet
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ page: 'about' });
                  }}
                  className="hover:text-emerald-700 transition-colors"
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="/blog"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ page: 'blog' });
                  }}
                  className="hover:text-emerald-700 transition-colors"
                >
                  Campus Journal
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ page: 'contact' });
                  }}
                  className="hover:text-emerald-700 transition-colors"
                >
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900">
              Primary Corridors
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>UNILAG Akoka ↔ UI Ibadan</li>
              <li>UNILAG Akoka ↔ OAU Ile-Ife</li>
              <li>UNIABUJA ↔ ABU Samaru Zaria</li>
              <li>UNN Nsukka ↔ Abuja Utako</li>
              <li>UNIPORT Choba ↔ FUTO Owerri</li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900">App Access</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Manage student bookings, Naira wallet splits, driver manifests, and
              fleet operations.
            </p>
            <button
              type="button"
              onClick={() =>
                isSignedIn ? onNavigate({ page: 'portal' }) : onSignIn()
              }
              className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {isSignedIn ? 'Go to Transit Portal' : 'Sign In with Google'}
            </button>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} CampusRide Nigeria · Safe Student Interstate Transit</p>
          <p>24/7 Campus Safety Desk · Lagos · Ibadan · Abuja · Port Harcourt</p>
        </div>
      </div>
    </footer>
  );
};
