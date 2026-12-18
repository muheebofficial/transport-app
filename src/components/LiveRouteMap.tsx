import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, Navigation, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export interface MapVehiclePin {
  id: string;
  label: string;
  subtitle: string;
  lat: number;
  lng: number;
  kind: 'bus_18' | 'shared_sedan' | 'luxury_hire' | 'active_ride';
}

interface LiveRouteMapProps {
  origin?: { lat: number; lng: number; label: string };
  destination?: { lat: number; lng: number; label: string };
  vehicles?: MapVehiclePin[];
  userLocation?: { lat: number; lng: number } | null;
  onRequestLocation?: () => void;
  heightClass?: string;
  onRouteMetrics?: (metrics: { distanceKm: number; durationMins: number }) => void;
}

interface PolylineLike {
  setMap: (map: unknown) => void;
  getMap: () => unknown;
  setOptions: (opts: {
    strokeColor?: string;
    strokeOpacity?: number;
    strokeWeight?: number;
  }) => void;
}

interface ComputedRouteLike {
  createPolylines: () => PolylineLike[];
  viewport?: unknown;
  distanceMeters?: number;
  durationMillis?: number;
}

interface ComputeRoutesResponseLike {
  routes?: ComputedRouteLike[];
}

interface RoutesLibLike {
  Route: {
    computeRoutes: (req: {
      origin: { lat: number; lng: number };
      destination: { lat: number; lng: number };
      travelMode: 'DRIVING';
      fields: string[];
    }) => Promise<ComputeRoutesResponseLike>;
  };
}

function RoutePolylineLayer({
  origin,
  destination,
  onRouteMetrics,
}: {
  origin?: { lat: number; lng: number; label: string };
  destination?: { lat: number; lng: number; label: string };
  onRouteMetrics?: (metrics: { distanceKm: number; durationMins: number }) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as unknown as RoutesLibLike | null;
  const polylinesRef = useRef<PolylineLike[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: Promise<ComputeRoutesResponseLike>;
  } | null>(null);
  const onRouteMetricsRef = useRef(onRouteMetrics);

  useEffect(() => {
    onRouteMetricsRef.current = onRouteMetrics;
  });

  const originLat = origin?.lat ?? null;
  const originLng = origin?.lng ?? null;
  const destLat = destination?.lat ?? null;
  const destLng = destination?.lng ?? null;

  useEffect(() => {
    if (
      originLat === null ||
      originLng === null ||
      destLat === null ||
      destLng === null
    ) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      return;
    }

    if (!routesLib || !map) return;

    const requestKey = `${originLat.toFixed(4)},${originLng.toFixed(4)}->${destLat.toFixed(4)},${destLng.toFixed(4)}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: Promise<ComputeRoutesResponseLike>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];

      activePromise = routesLib.Route.computeRoutes({
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then((res: ComputeRoutesResponseLike) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const primaryRoute = res?.routes?.[0];
        if (!primaryRoute) return;

        const created = primaryRoute.createPolylines();
        created.forEach((polyline: PolylineLike) => {
          polyline.setOptions({
            strokeColor: '#059669',
            strokeOpacity: 0.9,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = created;

        if (primaryRoute.viewport) {
          (map as unknown as { fitBounds: (b: unknown) => void }).fitBounds(
            primaryRoute.viewport
          );
        }

        if (
          typeof primaryRoute.distanceMeters === 'number' &&
          typeof primaryRoute.durationMillis === 'number'
        ) {
          onRouteMetricsRef.current?.({
            distanceKm: Math.round(primaryRoute.distanceMeters / 1000),
            durationMins: Math.round(primaryRoute.durationMillis / 60000),
          });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('Quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originLat, originLng, destLat, destLng]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function VehicleMarkerItem({ vehicle }: { vehicle: MapVehiclePin }) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  const badgeBg =
    vehicle.kind === 'active_ride'
      ? 'bg-emerald-600 text-white border-white'
      : vehicle.kind === 'luxury_hire'
        ? 'bg-slate-900 text-white border-white'
        : vehicle.kind === 'shared_sedan'
          ? 'bg-sky-700 text-white border-white'
          : 'bg-emerald-700 text-white border-white';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: vehicle.lat, lng: vehicle.lng }}
        onClick={() => setOpen((v) => !v)}
        title={vehicle.label}
      >
        <div
          className={`flex items-center gap-1.5 rounded-lg border-2 px-2 py-1 text-[11px] font-semibold shadow-md ${badgeBg}`}
        >
          <Navigation className="h-3 w-3" />
          <span className="whitespace-nowrap">{vehicle.label}</span>
        </div>
      </AdvancedMarker>

      {open && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)}>
          <div className="p-1 text-xs text-slate-800">
            <p className="font-semibold text-slate-900">{vehicle.label}</p>
            <p className="mt-0.5 text-slate-600">{vehicle.subtitle}</p>
            <p className="mt-1 font-mono text-[11px] text-slate-500">
              {vehicle.lat.toFixed(4)}, {vehicle.lng.toFixed(4)}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MyLocationMapControl({
  userLocation,
  onRequestLocation,
}: {
  userLocation?: { lat: number; lng: number } | null;
  onRequestLocation?: () => void;
}) {
  const map = useMap();

  const handleClick = () => {
    if (userLocation && map) {
      map.panTo({ lat: userLocation.lat, lng: userLocation.lng });
      map.setZoom(12);
    } else {
      onRequestLocation?.();
    }
  };

  return (
    <div className="absolute bottom-3 left-3 z-10">
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md hover:bg-slate-50 cursor-pointer"
      >
        <Navigation className="h-3.5 w-3.5 text-sky-600" />
        {userLocation ? 'Center My GPS' : 'Enable Google Location'}
      </button>
    </div>
  );
}

export const LiveRouteMap: React.FC<LiveRouteMapProps> = ({
  origin,
  destination,
  vehicles = [],
  userLocation,
  onRequestLocation,
  heightClass = 'h-[360px] md:h-[440px]',
  onRouteMetrics,
}) => {
  const isOnline = useOnlineStatus();
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const defaultCenter = origin
    ? {
        lat: destination ? (origin.lat + destination.lat) / 2 : origin.lat,
        lng: destination ? (origin.lng + destination.lng) / 2 : origin.lng,
      }
    : { lat: 9.0765, lng: 7.3986 }; // Nigeria center (Abuja)

  if (!isOnline || !apiKey) {
    return (
      <div
        className={`${heightClass} w-full rounded-xl border border-slate-200 bg-slate-100 flex flex-col justify-between p-6`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            {!isOnline ? (
              <WifiOff className="h-4 w-4 text-amber-600" />
            ) : (
              <Compass className="h-4 w-4 text-emerald-600" />
            )}
            <span>
              {!isOnline
                ? 'Offline Corridor Telemetry (Cached GPS)'
                : 'Interstate Corridor Schematic'}
            </span>
          </div>
          <span className="font-mono text-xs text-slate-500">
            {vehicles.length} active unit{vehicles.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="my-auto flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div className="max-w-[42%]">
              <p className="text-xs text-slate-500">Origin Terminal</p>
              <p className="text-sm font-semibold text-slate-900 truncate">
                {origin?.label || 'Nigeria Campus Network'}
              </p>
              {origin && (
                <p className="font-mono text-[11px] text-slate-500">
                  {origin.lat.toFixed(3)}, {origin.lng.toFixed(3)}
                </p>
              )}
            </div>
            <div className="flex-1 border-t-2 border-dashed border-emerald-500 relative">
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-slate-100 px-2 text-[11px] font-mono text-emerald-700">
                GPS SYNC
              </span>
            </div>
            <div className="max-w-[42%] text-right">
              <p className="text-xs text-slate-500">Destination</p>
              <p className="text-sm font-semibold text-slate-900 truncate">
                {destination?.label || 'Select Corridor'}
              </p>
              {destination && (
                <p className="font-mono text-[11px] text-slate-500">
                  {destination.lat.toFixed(3)}, {destination.lng.toFixed(3)}
                </p>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Live Google Maps tiles resume automatically when connectivity is restored.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`${heightClass} relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100`}
    >
      <APIProvider
        apiKey={apiKey}
        libraries={['marker', 'routes']}
        language="en"
        region="NG"
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={defaultCenter}
          defaultZoom={origin && destination ? 7 : 6}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <RoutePolylineLayer
            origin={origin}
            destination={destination}
            onRouteMetrics={onRouteMetrics}
          />

          {userLocation && (
            <AdvancedMarker
              position={{ lat: userLocation.lat, lng: userLocation.lng }}
              title="Your Live Google Location"
            >
              <div className="relative flex h-6 w-6 items-center justify-center">
                <span className="h-6 w-6 rounded-full bg-sky-500/25 border border-sky-500/50" />
                <span className="absolute h-3 w-3 rounded-full bg-sky-600 border-2 border-white shadow" />
              </div>
            </AdvancedMarker>
          )}

          {origin && (
            <AdvancedMarker
              position={{ lat: origin.lat, lng: origin.lng }}
              title={origin.label}
            >
              <Pin
                background="#059669"
                borderColor="#065f46"
                glyphColor="#ffffff"
              />
            </AdvancedMarker>
          )}

          {destination && (
            <AdvancedMarker
              position={{ lat: destination.lat, lng: destination.lng }}
              title={destination.label}
            >
              <Pin
                background="#0f172a"
                borderColor="#020617"
                glyphColor="#ffffff"
              />
            </AdvancedMarker>
          )}

          {vehicles.map((v) => (
            <VehicleMarkerItem key={v.id} vehicle={v} />
          ))}

          <MyLocationMapControl
            userLocation={userLocation}
            onRequestLocation={onRequestLocation}
          />
        </GoogleMap>
      </APIProvider>
    </div>
  );
};
