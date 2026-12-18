import type { InterstateRoute, RideBooking, Wallet } from '../types/campusRide';

const KEYS = {
  ROUTES: 'campusride_cached_routes_v1',
  RIDES: 'campusride_cached_rides_v1',
  WALLET: 'campusride_cached_wallet_v1',
  OUTBOX: 'campusride_offline_outbox_v1',
  SEED_SENTINEL: 'campusride_seeded_v1',
} as const;

export interface OfflineQueuedBooking {
  localId: string;
  queuedAt: string;
  routeId: string;
  vehicleType: 'bus_18' | 'shared_sedan' | 'luxury_hire';
  seatsBooked: number;
  fareNgn: number;
  discountNgn: number;
  finalFareNgn: number;
  paymentMethod: 'wallet' | 'split_wallet' | 'cash_terminal';
  splitEmails: string[];
  originName: string;
  destName: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
}

export function saveCachedRoutes(routes: InterstateRoute[]) {
  try {
    localStorage.setItem(KEYS.ROUTES, JSON.stringify(routes));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCachedRoutes(): InterstateRoute[] {
  try {
    const raw = localStorage.getItem(KEYS.ROUTES);
    return raw ? (JSON.parse(raw) as InterstateRoute[]) : [];
  } catch {
    return [];
  }
}

export function saveCachedRides(uid: string, rides: RideBooking[]) {
  try {
    localStorage.setItem(`${KEYS.RIDES}_${uid}`, JSON.stringify(rides.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCachedRides(uid: string): RideBooking[] {
  try {
    const raw = localStorage.getItem(`${KEYS.RIDES}_${uid}`);
    return raw ? (JSON.parse(raw) as RideBooking[]) : [];
  } catch {
    return [];
  }
}

export function saveCachedWallet(uid: string, wallet: Wallet) {
  try {
    localStorage.setItem(`${KEYS.WALLET}_${uid}`, JSON.stringify(wallet));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCachedWallet(uid: string): Wallet | null {
  try {
    const raw = localStorage.getItem(`${KEYS.WALLET}_${uid}`);
    return raw ? (JSON.parse(raw) as Wallet) : null;
  } catch {
    return null;
  }
}

export function getOfflineOutbox(uid: string): OfflineQueuedBooking[] {
  try {
    const raw = localStorage.getItem(`${KEYS.OUTBOX}_${uid}`);
    return raw ? (JSON.parse(raw) as OfflineQueuedBooking[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineBooking(uid: string, item: OfflineQueuedBooking): OfflineQueuedBooking[] {
  const existing = getOfflineOutbox(uid);
  const next = [item, ...existing];
  try {
    localStorage.setItem(`${KEYS.OUTBOX}_${uid}`, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearOfflineBooking(uid: string, localId: string): OfflineQueuedBooking[] {
  const next = getOfflineOutbox(uid).filter((i) => i.localId !== localId);
  try {
    localStorage.setItem(`${KEYS.OUTBOX}_${uid}`, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function hasSeededFlag(): boolean {
  try {
    return localStorage.getItem(KEYS.SEED_SENTINEL) === 'true';
  } catch {
    return false;
  }
}

export function markSeededFlag() {
  try {
    localStorage.setItem(KEYS.SEED_SENTINEL, 'true');
  } catch {
    // Ignore
  }
}
