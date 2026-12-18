import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_NIGERIAN_ROUTES,
  SEED_FLEET_DRIVERS,
} from '../data/nigerianRoutes';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  auth,
  db,
  OperationType,
  handleFirestoreError,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  clearOfflineBooking,
  enqueueOfflineBooking,
  getOfflineOutbox,
  hasSeededFlag,
  loadCachedRides,
  loadCachedRoutes,
  loadCachedWallet,
  markSeededFlag,
  saveCachedRides,
  saveCachedRoutes,
  saveCachedWallet,
  type OfflineQueuedBooking,
} from '../lib/offlineStore';
import {
  BLUEPRINT_LIMITS,
  sanitizeText,
  type AdminRecord,
  type AdminTier,
  type AuditLog,
  type DriverProfile,
  type FareSplit,
  type InterstateRoute,
  type PaymentMethod,
  type RideBooking,
  type RideStatus,
  type UserProfile,
  type VehicleType,
  type VerificationStatus,
  type Wallet,
  type WalletTransaction,
} from '../types/campusRide';

export type WorkspaceMode = 'student' | 'driver' | 'admin';
export type LocationPermissionState =
  | 'checking'
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unsupported';

export interface LiveGeoCoordinates {
  lat: number;
  lng: number;
  accuracyMeters: number;
  heading: number | null;
  updatedAt: number;
}

const BOOTSTRAP_MASTER_EMAIL = 'sulaimanmuheeb4@gmail.com';

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  adminRecord: AdminRecord | null;
  isAdmin: boolean;
  adminTier: AdminTier | null;
  sessionCompleted: boolean;
  locationStatus: LocationPermissionState;
  userLocation: LiveGeoCoordinates | null;
  locationError: string | null;
  requestGoogleLocation: () => Promise<boolean>;
  wallet: Wallet | null;
  walletTransactions: WalletTransaction[];
  routes: InterstateRoute[];
  myRides: RideBooking[];
  driverQueueRides: RideBooking[];
  allRidesAdmin: RideBooking[];
  allUsersAdmin: UserProfile[];
  allDrivers: DriverProfile[];
  myDriverProfile: DriverProfile | null;
  fareSplits: FareSplit[];
  allAdmins: AdminRecord[];
  auditLogs: AuditLog[];
  outbox: OfflineQueuedBooking[];
  workspace: WorkspaceMode;
  setWorkspace: (mode: WorkspaceMode) => void;
  toast: { type: 'success' | 'info' | 'error'; text: string } | null;
  clearToast: () => void;
  showToast: (type: 'success' | 'info' | 'error', text: string) => void;
  loginWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  completeOnboarding: (input: {
    displayName: string;
    phone: string;
    university: string;
    matricNumber: string;
    academicLevel: string;
    campusEmail: string;
    emergencyContact: string;
    role: 'student' | 'driver';
  }) => Promise<void>;
  submitStudentVerification: (input: {
    university: string;
    matricNumber: string;
    academicLevel: string;
    campusEmail: string;
  }) => Promise<void>;
  topUpWallet: (amountNgn: number, methodLabel: string) => Promise<void>;
  bookRide: (input: {
    route: InterstateRoute;
    vehicleType: VehicleType;
    seatsBooked: number;
    paymentMethod: PaymentMethod;
    splitEmails: string[];
  }) => Promise<RideBooking | null>;
  cancelRide: (rideId: string) => Promise<void>;
  payFareSplit: (split: FareSplit) => Promise<void>;
  registerAsDriver: (input: {
    vehicleType: VehicleType;
    vehicleModel: string;
    plateNumber: string;
    licenseNumber: string;
    capacity: number;
    corridorId: string;
  }) => Promise<void>;
  toggleDriverOnline: (online: boolean) => Promise<void>;
  acceptRideAsDriver: (ride: RideBooking) => Promise<void>;
  updateRideProgress: (
    ride: RideBooking,
    nextStatus: RideStatus,
    lat?: number,
    lng?: number
  ) => Promise<void>;
  verifyStudentAdmin: (
    targetUid: string,
    status: VerificationStatus
  ) => Promise<void>;
  approveDriverAdmin: (driverId: string, approved: boolean) => Promise<void>;
  grantAdminTier: (input: {
    uid: string;
    email: string;
    displayName: string;
    tier: AdminTier;
  }) => Promise<void>;
  revokeAdminTier: (adminUid: string) => Promise<void>;
  toggleWalletFreeze: (targetUid: string, isFrozen: boolean) => Promise<void>;
  seedInitialData: () => Promise<void>;
  saveRouteAdmin: (route: Omit<InterstateRoute, 'createdAt' | 'updatedAt'>) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const isOnline = useOnlineStatus();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [adminRecord, setAdminRecord] = useState<AdminRecord | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [walletTransactions, setWalletTransactions] = useState<
    WalletTransaction[]
  >([]);
  const [routes, setRoutes] = useState<InterstateRoute[]>(() => {
    const cached = loadCachedRoutes();
    return cached.length > 0 ? cached : DEFAULT_NIGERIAN_ROUTES;
  });
  const [myRides, setMyRides] = useState<RideBooking[]>([]);
  const [driverQueueRides, setDriverQueueRides] = useState<RideBooking[]>([]);
  const [allRidesAdmin, setAllRidesAdmin] = useState<RideBooking[]>([]);
  const [allUsersAdmin, setAllUsersAdmin] = useState<UserProfile[]>([]);
  const [allDrivers, setAllDrivers] = useState<DriverProfile[]>([]);
  const [myDriverProfile, setMyDriverProfile] = useState<DriverProfile | null>(
    null
  );
  const [fareSplitsCreated, setFareSplitsCreated] = useState<FareSplit[]>([]);
  const [fareSplitsInvited, setFareSplitsInvited] = useState<FareSplit[]>([]);
  const [allAdmins, setAllAdmins] = useState<AdminRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [outbox, setOutbox] = useState<OfflineQueuedBooking[]>([]);
  const [workspace, setWorkspaceState] = useState<WorkspaceMode>('student');
  const [locationStatus, setLocationStatus] =
    useState<LocationPermissionState>(() =>
      typeof navigator !== 'undefined' && 'geolocation' in navigator
        ? 'checking'
        : 'unsupported'
    );
  const [userLocation, setUserLocation] = useState<LiveGeoCoordinates | null>(
    null
  );
  const [locationError, setLocationError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const syncingOutboxRef = useRef(false);
  const manualWorkspaceRef = useRef(false);
  const watchIdRef = useRef<number | null>(null);
  const lastDriverSyncAtRef = useRef<number>(0);

  const setWorkspace = (mode: WorkspaceMode) => {
    manualWorkspaceRef.current = true;
    setWorkspaceState(mode);
  };

  const showToast = (type: 'success' | 'info' | 'error', text: string) => {
    setToast({ type, text });
  };
  const clearToast = () => setToast(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const isBootstrapMaster =
    firebaseUser?.email?.toLowerCase() === BOOTSTRAP_MASTER_EMAIL &&
    firebaseUser?.emailVerified === true;

  const isAdmin =
    isBootstrapMaster || Boolean(adminRecord && adminRecord.isActive);

  const adminTier: AdminTier | null = isBootstrapMaster
    ? 'super_admin'
    : adminRecord?.isActive
      ? adminRecord.tier
      : null;

  const startLocationWatcher = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationStatus('unsupported');
      return;
    }
    if (watchIdRef.current !== null) return;
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setLocationStatus('granted');
        setLocationError(null);
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy || 0),
          heading: pos.coords.heading ?? null,
          updatedAt: Date.now(),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setLocationStatus('denied');
          setLocationError(
            'Browser blocked Google Location access. Allow location permission for CampusRide in your address bar.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 15000,
        timeout: 15000,
      }
    );
  };

  const requestGoogleLocation = async (): Promise<boolean> => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationStatus('unsupported');
      setLocationError(
        'Device geolocation is not supported in this browser context.'
      );
      return false;
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocationStatus('granted');
          setLocationError(null);
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyMeters: Math.round(pos.coords.accuracy || 0),
            heading: pos.coords.heading ?? null,
            updatedAt: Date.now(),
          });
          startLocationWatcher();
          resolve(true);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setLocationStatus('denied');
            setLocationError(
              'Location permission was denied. Please enable Location access in browser site settings and retry.'
            );
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            setLocationStatus('prompt');
            setLocationError(
              'GPS signal unavailable right now. Turn on device Location services and retry.'
            );
          } else {
            setLocationStatus('prompt');
            setLocationError(
              'Location request timed out. Click Enable Google Location again.'
            );
          }
          resolve(false);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 10000,
          timeout: 12000,
        }
      );
    });
  };

  // Always check & automatically request Google Location permission on mount
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationStatus('unsupported');
      return;
    }

    let cancelled = false;
    let permStatusRef: PermissionStatus | null = null;
    const onPermChange = () => {
      if (cancelled || !permStatusRef) return;
      if (permStatusRef.state === 'granted') {
        void requestGoogleLocation();
      } else if (permStatusRef.state === 'denied') {
        setLocationStatus('denied');
      } else {
        setLocationStatus('prompt');
      }
    };

    if ('permissions' in navigator && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((perm) => {
          if (cancelled) return;
          permStatusRef = perm;
          perm.addEventListener('change', onPermChange);
          if (perm.state === 'denied') {
            setLocationStatus('denied');
          } else {
            if (perm.state === 'prompt') setLocationStatus('prompt');
            void requestGoogleLocation();
          }
        })
        .catch(() => {
          if (!cancelled) void requestGoogleLocation();
        });
    } else {
      void requestGoogleLocation();
    }

    return () => {
      cancelled = true;
      if (permStatusRef) {
        permStatusRef.removeEventListener('change', onPermChange);
      }
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  // 1. Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        manualWorkspaceRef.current = false;
        setProfile(null);
        setAdminRecord(null);
        setWallet(null);
        setWalletTransactions([]);
        setMyRides([]);
        setDriverQueueRides([]);
        setAllRidesAdmin([]);
        setAllUsersAdmin([]);
        setMyDriverProfile(null);
        setFareSplitsCreated([]);
        setFareSplitsInvited([]);
        setAllAdmins([]);
        setAuditLogs([]);
        setOutbox([]);
        setWorkspaceState('student');
        return;
      }

      // Hydrate offline caches immediately for zero-latency low-connectivity boot
      const cachedRides = loadCachedRides(user.uid);
      if (cachedRides.length > 0) setMyRides(cachedRides);
      const cachedWallet = loadCachedWallet(user.uid);
      if (cachedWallet) setWallet(cachedWallet);
      setOutbox(getOfflineOutbox(user.uid));

      // Ensure user profile & wallet exist
      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          const initialUser: UserProfile = {
            uid: user.uid,
            displayName: sanitizeText(
              user.displayName || user.email?.split('@')[0] || 'Student Rider',
              BLUEPRINT_LIMITS.MAX_NAME_LEN
            ),
            email: sanitizeText(user.email || '', BLUEPRINT_LIMITS.MAX_EMAIL_LEN),
            role: 'student',
            verificationStatus: 'unverified',
            onboardingCompleted: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialUser);
        }

        const walletRef = doc(db, 'wallets', user.uid);
        const walletSnap = await getDoc(walletRef);
        if (!walletSnap.exists()) {
          await setDoc(walletRef, {
            userId: user.uid,
            balanceNgn: 0,
            totalFundedNgn: 0,
            totalSpentNgn: 0,
            currency: 'NGN',
            isFrozen: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn('Bootstrap check skipped (offline or rules):', err);
      }
    });
    return unsub;
  }, []);

  const uid = firebaseUser?.uid ?? null;
  const userEmail = firebaseUser?.email ?? null;

  // 2. Core User, Admin, Wallet, Routes, Rides, Splits & Driver Listeners
  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'admins', uid),
        (snap) => {
          setAdminRecord(snap.exists() ? (snap.data() as AdminRecord) : null);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `admins/${uid}`)
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'wallets', uid),
        (snap) => {
          if (snap.exists()) {
            const w = snap.data() as Wallet;
            setWallet(w);
            saveCachedWallet(uid, w);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `wallets/${uid}`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'wallet_transactions'),
          where('userId', '==', uid),
          limit(30)
        ),
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as WalletTransaction),
          }));
          setWalletTransactions(list);
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, 'wallet_transactions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'routes'), where('isActive', '==', true), limit(25)),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<InterstateRoute, 'id'>),
            }));
            setRoutes(list);
            saveCachedRoutes(list);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'routes')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'rides'), where('riderId', '==', uid), limit(25)),
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<RideBooking, 'id'>),
          }));
          setMyRides(list);
          saveCachedRides(uid, list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'rides')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'drivers', uid),
        (snap) => {
          setMyDriverProfile(
            snap.exists()
              ? { id: snap.id, ...(snap.data() as DriverProfile) }
              : null
          );
        },
        (err) => handleFirestoreError(err, OperationType.GET, `drivers/${uid}`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'drivers'),
          where('isApproved', '==', true),
          limit(30)
        ),
        (snap) => {
          setAllDrivers(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as DriverProfile),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'drivers')
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'fare_splits'),
          where('creatorId', '==', uid),
          limit(25)
        ),
        (snap) => {
          setFareSplitsCreated(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<FareSplit, 'id'>),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'fare_splits')
      )
    );

    if (userEmail) {
      unsubs.push(
        onSnapshot(
          query(
            collection(db, 'fare_splits'),
            where('participantEmail', '==', userEmail),
            limit(25)
          ),
          (snap) => {
            setFareSplitsInvited(
              snap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<FareSplit, 'id'>),
              }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'fare_splits')
        )
      );
    }

    return () => unsubs.forEach((fn) => fn());
  }, [authReady, uid, userEmail]);

  // 3. Driver Queue Listener (only when user is an approved driver or admin)
  const isApprovedDriver = Boolean(myDriverProfile?.isApproved);
  useEffect(() => {
    if (!authReady || !uid || (!isApprovedDriver && !isAdmin)) return;

    const unsubRequested = onSnapshot(
      query(
        collection(db, 'rides'),
        where('status', '==', 'requested'),
        limit(25)
      ),
      (snap) => {
        setDriverQueueRides(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<RideBooking, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'rides')
    );

    return unsubRequested;
  }, [authReady, uid, isApprovedDriver, isAdmin]);

  // 3b. Sync active workspace once user role/admin status resolves & keep online driver GPS live
  useEffect(() => {
    if (!authReady || !uid || manualWorkspaceRef.current) return;
    if (isAdmin) {
      setWorkspaceState('admin');
    } else if (profile?.role === 'driver') {
      setWorkspaceState('driver');
    }
  }, [authReady, uid, isAdmin, profile?.role]);

  useEffect(() => {
    if (
      !authReady ||
      !uid ||
      !isOnline ||
      !myDriverProfile?.isOnline ||
      !userLocation
    ) {
      return;
    }
    const now = Date.now();
    if (now - lastDriverSyncAtRef.current < 20000) return;
    lastDriverSyncAtRef.current = now;
    void updateDoc(doc(db, 'drivers', uid), {
      currentLat: Number(userLocation.lat.toFixed(5)),
      currentLng: Number(userLocation.lng.toFixed(5)),
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Non-blocking background GPS heartbeat
    });
  }, [authReady, uid, isOnline, myDriverProfile?.isOnline, userLocation]);

  // 4. Master Admin Real-Time Fleet & Analytics Listeners
  useEffect(() => {
    if (!authReady || !uid || !isAdmin) return;

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'rides'), limit(50)),
        (snap) => {
          setAllRidesAdmin(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<RideBooking, 'id'>),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'rides')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users'), limit(50)),
        (snap) => {
          setAllUsersAdmin(
            snap.docs.map((d) => d.data() as UserProfile)
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'admins'), limit(25)),
        (snap) => {
          setAllAdmins(snap.docs.map((d) => d.data() as AdminRecord));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'audit_logs'),
          orderBy('createdAt', 'desc'),
          limit(30)
        ),
        (snap) => {
          setAuditLogs(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<AuditLog, 'id'>),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
      )
    );

    // Also load unapproved/all drivers for admin review
    unsubs.push(
      onSnapshot(
        query(collection(db, 'drivers'), limit(40)),
        (snap) => {
          setAllDrivers(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as DriverProfile),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'drivers')
      )
    );

    return () => unsubs.forEach((fn) => fn());
  }, [authReady, uid, isAdmin]);

  // 5. One-time guarded seed of Nigerian Interstate Routes & Fleet when Admin connects
  useEffect(() => {
    if (!authReady || !uid || !isAdmin || !isOnline || hasSeededFlag()) return;

    const runSeedOnce = async () => {
      try {
        const snap = await getDocs(query(collection(db, 'routes'), limit(1)));
        if (snap.empty) {
          await seedInitialDataInternal();
        }
        markSeededFlag();
      } catch (err) {
        console.warn('Initial seed check skipped:', err);
      }
    };
    void runSeedOnce();
  }, [authReady, uid, isAdmin, isOnline]);

  // 6. Auto-sync Offline Queued Bookings when connection is restored
  useEffect(() => {
    if (!isOnline || !authReady || !uid || outbox.length === 0 || syncingOutboxRef.current) {
      return;
    }
    syncingOutboxRef.current = true;
    const flush = async () => {
      for (const item of outbox) {
        const matchedRoute =
          routes.find((r) => r.id === item.routeId) || DEFAULT_NIGERIAN_ROUTES[0];
        try {
          await executeCloudBooking({
            route: matchedRoute,
            vehicleType: item.vehicleType,
            seatsBooked: item.seatsBooked,
            paymentMethod: item.paymentMethod,
            splitEmails: item.splitEmails,
          });
          setOutbox(clearOfflineBooking(uid, item.localId));
        } catch {
          // Leave in queue for manual retry
        }
      }
      syncingOutboxRef.current = false;
      showToast('success', 'Offline bookings synced to CampusRide cloud.');
    };
    void flush();
  }, [isOnline, authReady, uid, outbox.length]);

  const fareSplits = useMemo(() => {
    const map: Record<string, FareSplit> = {};
    [...fareSplitsCreated, ...fareSplitsInvited].forEach((s) => {
      map[s.id] = s;
    });
    return Object.values(map);
  }, [fareSplitsCreated, fareSplitsInvited]);

  const seedInitialDataInternal = async () => {
    if (!firebaseUser) return;
    const batch = writeBatch(db);
    DEFAULT_NIGERIAN_ROUTES.forEach((rt) => {
      batch.set(doc(db, 'routes', rt.id), {
        code: rt.code,
        originCampus: rt.originCampus,
        originCity: rt.originCity,
        originLat: rt.originLat,
        originLng: rt.originLng,
        destCampus: rt.destCampus,
        destCity: rt.destCity,
        destLat: rt.destLat,
        destLng: rt.destLng,
        distanceKm: rt.distanceKm,
        estimatedMinutes: rt.estimatedMinutes,
        busFareNgn: rt.busFareNgn,
        shareFareNgn: rt.shareFareNgn,
        luxuryFareNgn: rt.luxuryFareNgn,
        isActive: rt.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    SEED_FLEET_DRIVERS.forEach((drv) => {
      batch.set(doc(db, 'drivers', drv.id), {
        userId: drv.userId,
        displayName: drv.displayName,
        vehicleType: drv.vehicleType,
        vehicleModel: drv.vehicleModel,
        plateNumber: drv.plateNumber,
        licenseNumber: drv.licenseNumber,
        capacity: drv.capacity,
        corridorId: drv.corridorId,
        isOnline: drv.isOnline,
        isApproved: drv.isApproved,
        currentLat: drv.currentLat,
        currentLng: drv.currentLng,
        rating: drv.rating,
        totalTrips: drv.totalTrips,
        earningsNgn: drv.earningsNgn,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  };

  const writeAudit = async (action: string, targetId: string, details: string) => {
    if (!firebaseUser) return;
    const logId = makeId('aud');
    try {
      await setDoc(doc(db, 'audit_logs', logId), {
        actorUid: firebaseUser.uid,
        actorEmail: sanitizeText(firebaseUser.email || '', BLUEPRINT_LIMITS.MAX_EMAIL_LEN),
        actorTier: adminTier || 'super_admin',
        action: sanitizeText(action, 80),
        targetId: sanitizeText(targetId, BLUEPRINT_LIMITS.MAX_ID_LEN),
        details: sanitizeText(details, BLUEPRINT_LIMITS.MAX_DETAILS_LEN),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `audit_logs/${logId}`);
    }
  };

  const loginWithGoogle = async (): Promise<boolean> => {
    try {
      await signInWithGoogle();
      void requestGoogleLocation();
      showToast('success', 'Signed in with Google.');
      return true;
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        showToast('info', 'Google sign-in popup was closed before completing.');
      } else if (code === 'auth/popup-blocked') {
        showToast(
          'error',
          'Popup blocked by browser. Please allow popups for CampusRide to sign in.'
        );
      } else {
        showToast(
          'error',
          'Unable to complete Google sign-in. Please check your connection and try again.'
        );
      }
      return false;
    }
  };

  const logout = async () => {
    await signOutUser();
    showToast('info', 'Signed out cleanly.');
  };

  const completeOnboarding: AppContextValue['completeOnboarding'] = async (
    input
  ) => {
    if (!firebaseUser) return;
    const path = `users/${firebaseUser.uid}`;
    const hasEduEmail = input.campusEmail.trim().toLowerCase().endsWith('.edu.ng');
    const cleanMatric = sanitizeText(input.matricNumber, BLUEPRINT_LIMITS.MAX_MATRIC_LEN);
    const cleanUni = sanitizeText(input.university, BLUEPRINT_LIMITS.MAX_UNIVERSITY_LEN);
    const matricChanged =
      cleanMatric !== (profile?.matricNumber || '') ||
      cleanUni !== (profile?.university || '');

    const nextStatus: VerificationStatus =
      profile?.verificationStatus === 'verified' && !matricChanged
        ? 'verified'
        : cleanMatric.length >= 5
          ? 'pending'
          : profile?.verificationStatus || 'unverified';
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        displayName: sanitizeText(input.displayName, BLUEPRINT_LIMITS.MAX_NAME_LEN),
        phone: sanitizeText(input.phone, BLUEPRINT_LIMITS.MAX_PHONE_LEN),
        university: cleanUni,
        matricNumber: cleanMatric,
        academicLevel: sanitizeText(input.academicLevel, 24),
        campusEmail: sanitizeText(input.campusEmail, BLUEPRINT_LIMITS.MAX_EMAIL_LEN),
        emergencyContact: sanitizeText(input.emergencyContact, 80),
        role: input.role,
        verificationStatus: nextStatus,
        onboardingCompleted: true,
        updatedAt: serverTimestamp(),
      });
      if (!isAdmin) {
        manualWorkspaceRef.current = true;
        setWorkspaceState(input.role === 'driver' ? 'driver' : 'student');
      }
      void requestGoogleLocation();
      showToast(
        'success',
        hasEduEmail
          ? 'Session profile saved. Campus .edu.ng email flagged for priority ID verification.'
          : 'Campus session profile completed.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const submitStudentVerification: AppContextValue['submitStudentVerification'] =
    async (input) => {
      if (!firebaseUser) return;
      const path = `users/${firebaseUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          university: sanitizeText(input.university, BLUEPRINT_LIMITS.MAX_UNIVERSITY_LEN),
          matricNumber: sanitizeText(input.matricNumber, BLUEPRINT_LIMITS.MAX_MATRIC_LEN),
          academicLevel: sanitizeText(input.academicLevel, 24),
          campusEmail: sanitizeText(input.campusEmail, BLUEPRINT_LIMITS.MAX_EMAIL_LEN),
          verificationStatus: 'pending',
          updatedAt: serverTimestamp(),
        });
        showToast('success', 'Student ID submitted for campus verification.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    };

  const topUpWallet = async (amountNgn: number, methodLabel: string) => {
    if (!firebaseUser || !wallet) return;
    if (wallet.isFrozen) {
      showToast('error', 'Your wallet is currently frozen by finance compliance.');
      return;
    }
    const cleanAmount = Math.max(500, Math.min(2000000, Math.round(amountNgn)));
    const txId = makeId('tx');
    const batch = writeBatch(db);
    batch.update(doc(db, 'wallets', firebaseUser.uid), {
      balanceNgn: wallet.balanceNgn + cleanAmount,
      totalFundedNgn: wallet.totalFundedNgn + cleanAmount,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'wallet_transactions', txId), {
      userId: firebaseUser.uid,
      type: 'topup',
      amountNgn: cleanAmount,
      reference: `CR-${Date.now().toString().slice(-8)}`,
      description: sanitizeText(`Wallet funding via ${methodLabel}`, BLUEPRINT_LIMITS.MAX_DESC_LEN),
      status: 'completed',
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      showToast('success', `Wallet credited with ₦${cleanAmount.toLocaleString()}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `wallets/${firebaseUser.uid}`);
    }
  };

  const executeCloudBooking = async (input: {
    route: InterstateRoute;
    vehicleType: VehicleType;
    seatsBooked: number;
    paymentMethod: PaymentMethod;
    splitEmails: string[];
  }): Promise<RideBooking | null> => {
    if (!firebaseUser || !profile) return null;

    const unitFare =
      input.vehicleType === 'bus_18'
        ? input.route.busFareNgn
        : input.vehicleType === 'shared_sedan'
          ? input.route.shareFareNgn
          : input.route.luxuryFareNgn;

    const seats = input.vehicleType === 'luxury_hire' ? 1 : Math.max(1, input.seatsBooked);
    const grossFare = unitFare * seats;
    const isVerified = profile.verificationStatus === 'verified';
    const discountNgn = isVerified ? Math.round(grossFare * 0.15) : 0;
    const finalFareNgn = Math.max(500, grossFare - discountNgn);

    const validSplits = input.splitEmails
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.includes('@') && e !== firebaseUser.email?.toLowerCase())
      .slice(0, 3);

    const splitCount = input.paymentMethod === 'split_wallet' ? validSplits.length + 1 : 1;
    const myShare = Math.ceil(finalFareNgn / splitCount);

    if (
      (input.paymentMethod === 'wallet' || input.paymentMethod === 'split_wallet') &&
      (!wallet || wallet.balanceNgn < myShare || wallet.isFrozen)
    ) {
      showToast(
        'error',
        wallet?.isFrozen
          ? 'Wallet is frozen. Contact support.'
          : `Insufficient wallet balance. Need ₦${myShare.toLocaleString()}.`
      );
      return null;
    }

    // Ensure route exists in Firestore so relational rule check passes
    const routeSnap = await getDoc(doc(db, 'routes', input.route.id));
    if (!routeSnap.exists() && isAdmin) {
      await seedInitialDataInternal();
    }

    const rideId = makeId('ride');
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    const batch = writeBatch(db);

    const ridePayload = {
      riderId: firebaseUser.uid,
      riderName: sanitizeText(profile.displayName, BLUEPRINT_LIMITS.MAX_NAME_LEN),
      riderUniversity: sanitizeText(
        profile.university || 'Nigerian Campus Network',
        BLUEPRINT_LIMITS.MAX_UNIVERSITY_LEN
      ),
      riderVerified: isVerified,
      routeId: input.route.id,
      originName: sanitizeText(input.route.originCampus, 120),
      destName: sanitizeText(input.route.destCampus, 120),
      originLat: input.route.originLat,
      originLng: input.route.originLng,
      destLat: input.route.destLat,
      destLng: input.route.destLng,
      vehicleType: input.vehicleType,
      seatsBooked: seats,
      fareNgn: grossFare,
      discountNgn,
      finalFareNgn,
      boardingPin: pin,
      paymentMethod: input.paymentMethod,
      paymentStatus:
        input.paymentMethod === 'wallet'
          ? 'paid'
          : input.paymentMethod === 'split_wallet' && validSplits.length > 0
            ? 'partial_split'
            : input.paymentMethod === 'split_wallet'
              ? 'paid'
              : 'pending',
      status: 'requested',
      isSplit: input.paymentMethod === 'split_wallet' && validSplits.length > 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    batch.set(doc(db, 'rides', rideId), ridePayload);

    if (
      (input.paymentMethod === 'wallet' || input.paymentMethod === 'split_wallet') &&
      wallet
    ) {
      batch.update(doc(db, 'wallets', firebaseUser.uid), {
        balanceNgn: wallet.balanceNgn - myShare,
        totalSpentNgn: wallet.totalSpentNgn + myShare,
        updatedAt: serverTimestamp(),
      });
      const txId = makeId('tx');
      batch.set(doc(db, 'wallet_transactions', txId), {
        userId: firebaseUser.uid,
        type: 'ride_payment',
        amountNgn: myShare,
        reference: `RD-${rideId.slice(-6).toUpperCase()}`,
        description: sanitizeText(
          `${input.route.code} (${input.vehicleType.replace('_', ' ')})`,
          BLUEPRINT_LIMITS.MAX_DESC_LEN
        ),
        rideId,
        status: 'completed',
        createdAt: serverTimestamp(),
      });
    }

    if (input.paymentMethod === 'split_wallet' && validSplits.length > 0) {
      const eachPeerShare = Math.floor(finalFareNgn / splitCount);
      validSplits.forEach((peerEmail) => {
        const splitId = makeId('spl');
        batch.set(doc(db, 'fare_splits', splitId), {
          rideId,
          creatorId: firebaseUser.uid,
          creatorName: sanitizeText(profile.displayName, BLUEPRINT_LIMITS.MAX_NAME_LEN),
          participantEmail: sanitizeText(peerEmail, BLUEPRINT_LIMITS.MAX_EMAIL_LEN),
          amountNgn: eachPeerShare,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    try {
      await batch.commit();
      showToast('success', `Trip booked! Boarding PIN: ${pin}`);
      return {
        id: rideId,
        ...(ridePayload as Omit<RideBooking, 'id'>),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rides/${rideId}`);
      return null;
    }
  };

  const bookRide: AppContextValue['bookRide'] = async (input) => {
    if (!firebaseUser || !profile) return null;

    if (!isOnline) {
      const unitFare =
        input.vehicleType === 'bus_18'
          ? input.route.busFareNgn
          : input.vehicleType === 'shared_sedan'
            ? input.route.shareFareNgn
            : input.route.luxuryFareNgn;
      const seats = input.vehicleType === 'luxury_hire' ? 1 : input.seatsBooked;
      const gross = unitFare * seats;
      const discount = profile.verificationStatus === 'verified' ? Math.round(gross * 0.15) : 0;
      const finalFare = Math.max(500, gross - discount);

      const queued: OfflineQueuedBooking = {
        localId: makeId('off'),
        queuedAt: new Date().toISOString(),
        routeId: input.route.id,
        vehicleType: input.vehicleType,
        seatsBooked: seats,
        fareNgn: gross,
        discountNgn: discount,
        finalFareNgn: finalFare,
        paymentMethod: input.paymentMethod,
        splitEmails: input.splitEmails,
        originName: input.route.originCampus,
        destName: input.route.destCampus,
        originLat: input.route.originLat,
        originLng: input.route.originLng,
        destLat: input.route.destLat,
        destLng: input.route.destLng,
      };
      setOutbox(enqueueOfflineBooking(firebaseUser.uid, queued));
      showToast(
        'info',
        'Offline mode active: booking queued and will sync automatically when network returns.'
      );
      return null;
    }

    return executeCloudBooking(input);
  };

  const cancelRide = async (rideId: string) => {
    try {
      await updateDoc(doc(db, 'rides', rideId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      showToast('info', 'Booking cancelled.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rides/${rideId}`);
    }
  };

  const payFareSplit = async (split: FareSplit) => {
    if (!firebaseUser || !wallet) return;
    if (wallet.balanceNgn < split.amountNgn || wallet.isFrozen) {
      showToast('error', 'Insufficient wallet balance to settle split share.');
      return;
    }
    const batch = writeBatch(db);
    batch.update(doc(db, 'fare_splits', split.id), {
      participantUid: firebaseUser.uid,
      status: 'paid',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'wallets', firebaseUser.uid), {
      balanceNgn: wallet.balanceNgn - split.amountNgn,
      totalSpentNgn: wallet.totalSpentNgn + split.amountNgn,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'wallet_transactions', makeId('tx')), {
      userId: firebaseUser.uid,
      type: 'split_contribution',
      amountNgn: split.amountNgn,
      reference: `SPL-${split.id.slice(-6).toUpperCase()}`,
      description: `Fare split settled for ${split.creatorName}`,
      rideId: split.rideId,
      status: 'completed',
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      showToast('success', `Paid split share of ₦${split.amountNgn.toLocaleString()}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `fare_splits/${split.id}`);
    }
  };

  const registerAsDriver: AppContextValue['registerAsDriver'] = async (
    input
  ) => {
    if (!firebaseUser || !profile) return;
    const selectedRoute =
      routes.find((r) => r.id === input.corridorId) || DEFAULT_NIGERIAN_ROUTES[0];
    const path = `drivers/${firebaseUser.uid}`;
    try {
      await setDoc(doc(db, 'drivers', firebaseUser.uid), {
        userId: firebaseUser.uid,
        displayName: sanitizeText(profile.displayName, BLUEPRINT_LIMITS.MAX_NAME_LEN),
        vehicleType: input.vehicleType,
        vehicleModel: sanitizeText(input.vehicleModel, BLUEPRINT_LIMITS.MAX_VEHICLE_MODEL_LEN),
        plateNumber: sanitizeText(input.plateNumber.toUpperCase(), BLUEPRINT_LIMITS.MAX_PLATE_LEN),
        licenseNumber: sanitizeText(input.licenseNumber.toUpperCase(), BLUEPRINT_LIMITS.MAX_LICENSE_LEN),
        capacity: input.capacity,
        corridorId: input.corridorId,
        isOnline: false,
        isApproved: isAdmin, // Admin testing own driver console is auto-approved; standard drivers await Fleet Ops review
        currentLat: selectedRoute.originLat,
        currentLng: selectedRoute.originLng,
        rating: 5.0,
        totalTrips: 0,
        earningsNgn: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        'success',
        isAdmin
          ? 'Driver vehicle registered and active.'
          : 'Driver application submitted for Fleet Operations approval.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const toggleDriverOnline = async (online: boolean) => {
    if (!firebaseUser || !myDriverProfile) return;
    try {
      await updateDoc(doc(db, 'drivers', firebaseUser.uid), {
        isOnline: online,
        updatedAt: serverTimestamp(),
      });
      showToast('info', online ? 'You are now online for dispatch.' : 'Driver shift paused.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `drivers/${firebaseUser.uid}`);
    }
  };

  const acceptRideAsDriver = async (ride: RideBooking) => {
    if (!firebaseUser || !profile) return;
    const plate = myDriverProfile?.plateNumber || 'CR-ADMIN-01';
    const dLat = myDriverProfile?.currentLat ?? ride.originLat;
    const dLng = myDriverProfile?.currentLng ?? ride.originLng;
    try {
      await updateDoc(doc(db, 'rides', ride.id), {
        driverId: firebaseUser.uid,
        driverName: sanitizeText(
          myDriverProfile?.displayName || profile.displayName,
          BLUEPRINT_LIMITS.MAX_NAME_LEN
        ),
        vehiclePlate: plate,
        status: 'accepted',
        driverLat: dLat,
        driverLng: dLng,
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Accepted ride for ${ride.riderName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rides/${ride.id}`);
    }
  };

  const updateRideProgress = async (
    ride: RideBooking,
    nextStatus: RideStatus,
    lat?: number,
    lng?: number
  ) => {
    if (!firebaseUser) return;
    const batch = writeBatch(db);
    const nextLat = lat ?? ride.driverLat ?? ride.originLat;
    const nextLng = lng ?? ride.driverLng ?? ride.originLng;
    batch.update(doc(db, 'rides', ride.id), {
      status: nextStatus,
      driverLat: nextLat,
      driverLng: nextLng,
      ...(nextStatus === 'completed' ? { paymentStatus: 'paid' } : {}),
      updatedAt: serverTimestamp(),
    });

    if (myDriverProfile) {
      const driverPayout =
        nextStatus === 'completed' ? Math.round(ride.finalFareNgn * 0.85) : 0;
      batch.update(doc(db, 'drivers', firebaseUser.uid), {
        currentLat: nextLat,
        currentLng: nextLng,
        totalTrips: myDriverProfile.totalTrips + (nextStatus === 'completed' ? 1 : 0),
        earningsNgn: myDriverProfile.earningsNgn + driverPayout,
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      showToast('success', `Trip status updated to ${nextStatus.replace('_', ' ')}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rides/${ride.id}`);
    }
  };

  const verifyStudentAdmin = async (
    targetUid: string,
    status: VerificationStatus
  ) => {
    try {
      await updateDoc(doc(db, 'users', targetUid), {
        verificationStatus: status,
        updatedAt: serverTimestamp(),
      });
      await writeAudit(
        'STUDENT_VERIFICATION_UPDATED',
        targetUid,
        `Updated student verification status to ${status}`
      );
      showToast('success', `Student status updated to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
    }
  };

  const approveDriverAdmin = async (driverId: string, approved: boolean) => {
    try {
      await updateDoc(doc(db, 'drivers', driverId), {
        isApproved: approved,
        updatedAt: serverTimestamp(),
      });
      await writeAudit(
        'DRIVER_APPROVAL_UPDATED',
        driverId,
        `Set driver isApproved=${String(approved)}`
      );
      showToast(
        'success',
        approved ? 'Driver approved for fleet dispatch.' : 'Driver suspended.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `drivers/${driverId}`);
    }
  };

  const grantAdminTier: AppContextValue['grantAdminTier'] = async (input) => {
    if (!firebaseUser) return;
    const cleanUid = sanitizeText(input.uid, BLUEPRINT_LIMITS.MAX_ID_LEN);
    try {
      await setDoc(doc(db, 'admins', cleanUid), {
        uid: cleanUid,
        email: sanitizeText(input.email, BLUEPRINT_LIMITS.MAX_EMAIL_LEN),
        displayName: sanitizeText(input.displayName, BLUEPRINT_LIMITS.MAX_NAME_LEN),
        tier: input.tier,
        grantedBy: firebaseUser.uid,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAudit(
        'RBAC_TIER_GRANTED',
        cleanUid,
        `Granted ${input.tier} to ${input.email}`
      );
      showToast('success', `Assigned ${input.tier} role to ${input.displayName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `admins/${cleanUid}`);
    }
  };

  const revokeAdminTier = async (adminUid: string) => {
    try {
      await updateDoc(doc(db, 'admins', adminUid), {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
      await writeAudit(
        'RBAC_TIER_REVOKED',
        adminUid,
        'Deactivated admin RBAC access'
      );
      showToast('info', 'Admin access deactivated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `admins/${adminUid}`);
    }
  };

  const toggleWalletFreeze = async (targetUid: string, isFrozen: boolean) => {
    try {
      await updateDoc(doc(db, 'wallets', targetUid), {
        isFrozen,
        updatedAt: serverTimestamp(),
      });
      await writeAudit(
        'WALLET_FREEZE_TOGGLED',
        targetUid,
        `Set wallet isFrozen=${String(isFrozen)}`
      );
      showToast('info', isFrozen ? 'Wallet frozen.' : 'Wallet unfrozen.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `wallets/${targetUid}`);
    }
  };

  const seedInitialData = async () => {
    try {
      await seedInitialDataInternal();
      markSeededFlag();
      await writeAudit(
        'CORRIDORS_SYNCED',
        'routes',
        'Synced 8 interstate campus routes and 4 fleet drivers'
      );
      showToast('success', 'Nigerian interstate routes & fleet synced.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'routes');
    }
  };

  const saveRouteAdmin: AppContextValue['saveRouteAdmin'] = async (route) => {
    try {
      await setDoc(doc(db, 'routes', route.id), {
        ...route,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAudit(
        'ROUTE_UPSERTED',
        route.id,
        `Saved corridor ${route.code}: ${route.originCampus} -> ${route.destCampus}`
      );
      showToast('success', `Route ${route.code} saved.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `routes/${route.id}`);
    }
  };

  const sessionCompleted = Boolean(
    firebaseUser &&
      profile?.onboardingCompleted &&
      locationStatus === 'granted'
  );

  return (
    <AppContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        adminRecord,
        isAdmin,
        adminTier,
        sessionCompleted,
        locationStatus,
        userLocation,
        locationError,
        requestGoogleLocation,
        wallet,
        walletTransactions,
        routes,
        myRides,
        driverQueueRides,
        allRidesAdmin,
        allUsersAdmin,
        allDrivers,
        myDriverProfile,
        fareSplits,
        allAdmins,
        auditLogs,
        outbox,
        workspace,
        setWorkspace,
        toast,
        clearToast,
        showToast,
        loginWithGoogle,
        logout,
        completeOnboarding,
        submitStudentVerification,
        topUpWallet,
        bookRide,
        cancelRide,
        payFareSplit,
        registerAsDriver,
        toggleDriverOnline,
        acceptRideAsDriver,
        updateRideProgress,
        verifyStudentAdmin,
        approveDriverAdmin,
        grantAdminTier,
        revokeAdminTier,
        toggleWalletFreeze,
        seedInitialData,
        saveRouteAdmin,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
