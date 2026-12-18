import React, { useState } from 'react';
import {
  AlertTriangle,
  Compass,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const GoogleLocationTopBanner: React.FC = () => {
  const { locationStatus, userLocation, requestGoogleLocation } = useApp();
  const [requesting, setRequesting] = useState(false);

  if (locationStatus === 'granted' && userLocation) {
    return null;
  }

  const handleEnable = async () => {
    setRequesting(true);
    try {
      await requestGoogleLocation();
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Google Location activation required"
      className="border-b border-emerald-800/40 bg-slate-900 text-white px-4 py-2 text-xs"
    >
      <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-slate-200">
          <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span>
            {locationStatus === 'denied'
              ? 'Google Location access is blocked in your browser. Allow location permission to enable live pickup GPS and route matching.'
              : 'Enable Google Location for live pickup matching, corridor ETAs, and security convoy telemetry.'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleEnable}
          disabled={requesting}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Compass className="h-3 w-3" />
          {requesting
            ? 'Checking GPS...'
            : locationStatus === 'denied'
              ? 'Retry Google Location'
              : 'Enable Google Location'}
        </button>
      </div>
    </div>
  );
};

export const GoogleLocationPortalGate: React.FC = () => {
  const {
    locationStatus,
    userLocation,
    locationError,
    requestGoogleLocation,
  } = useApp();
  const [checking, setChecking] = useState(false);

  if (locationStatus === 'granted' && userLocation) {
    return null;
  }

  const handleActivate = async () => {
    setChecking(true);
    try {
      await requestGoogleLocation();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-location-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 md:p-7 shadow-2xl space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            {locationStatus === 'denied' ? (
              <AlertTriangle className="h-5 w-5 text-amber-600" />
            ) : (
              <MapPin className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
              Mandatory Google Location Security
            </p>
            <h2
              id="google-location-gate-title"
              className="mt-0.5 text-lg font-bold text-slate-900"
            >
              Enable Google Location to access your trip session
            </h2>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          CampusRide requires active Google GPS location to verify campus gate
          boarding, plot live Google Maps route telemetry, and synchronize
          safety escort tracking.
        </p>

        {locationError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 leading-relaxed">
            {locationError}
          </div>
        )}

        {locationStatus === 'denied' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1.5">
            <p className="font-semibold text-slate-900">
              How to allow Google Location:
            </p>
            <p>1. Click the lock / site-settings icon beside the URL bar.</p>
            <p>2. Switch Location permission to &ldquo;Allow&rdquo;.</p>
            <p>3. Click &ldquo;Verify &amp; Continue&rdquo; below.</p>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>
            Coordinates stay encrypted within your verified trip and driver
            dispatch session.
          </span>
        </div>

        <button
          type="button"
          onClick={handleActivate}
          disabled={checking}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          {checking
            ? 'Acquiring Google GPS Lock...'
            : locationStatus === 'denied'
              ? 'Verify & Enable Google Location'
              : 'Enable Google Location Now'}
        </button>
      </div>
    </div>
  );
};
