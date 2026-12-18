export type UserRole = 'student' | 'driver';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type AdminTier =
  | 'super_admin'
  | 'fleet_ops'
  | 'verification_officer'
  | 'finance_auditor';

export type VehicleType = 'bus_18' | 'shared_sedan' | 'luxury_hire';
export type RideStatus =
  | 'requested'
  | 'accepted'
  | 'en_route'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'wallet' | 'split_wallet' | 'cash_terminal';
export type PaymentStatus = 'paid' | 'partial_split' | 'pending';
export type WalletTxType =
  | 'topup'
  | 'ride_payment'
  | 'split_contribution'
  | 'driver_payout'
  | 'refund';

export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  MAX_ID_LEN: 128,
  MAX_NAME_LEN: 100,
  MAX_EMAIL_LEN: 160,
  MAX_PHONE_LEN: 24,
  MAX_UNIVERSITY_LEN: 120,
  MAX_MATRIC_LEN: 40,
  MAX_VEHICLE_MODEL_LEN: 80,
  MAX_PLATE_LEN: 20,
  MAX_LICENSE_LEN: 40,
  MAX_DESC_LEN: 200,
  MAX_DETAILS_LEN: 300,
} as const;

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  university?: string;
  matricNumber?: string;
  academicLevel?: string;
  campusEmail?: string;
  verificationStatus: VerificationStatus;
  onboardingCompleted: boolean;
  emergencyContact?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminRecord {
  uid: string;
  email: string;
  displayName: string;
  tier: AdminTier;
  grantedBy: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Wallet {
  userId: string;
  balanceNgn: number;
  totalFundedNgn: number;
  totalSpentNgn: number;
  currency: 'NGN';
  isFrozen: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WalletTransaction {
  id?: string;
  userId: string;
  type: WalletTxType;
  amountNgn: number;
  reference: string;
  description: string;
  rideId?: string;
  status: 'completed' | 'pending' | 'failed';
  createdAt?: unknown;
}

export interface DriverProfile {
  id?: string;
  userId: string;
  displayName: string;
  vehicleType: VehicleType;
  vehicleModel: string;
  plateNumber: string;
  licenseNumber: string;
  capacity: number;
  corridorId: string;
  isOnline: boolean;
  isApproved: boolean;
  currentLat: number;
  currentLng: number;
  rating: number;
  totalTrips: number;
  earningsNgn: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InterstateRoute {
  id: string;
  code: string;
  originCampus: string;
  originCity: string;
  originLat: number;
  originLng: number;
  destCampus: string;
  destCity: string;
  destLat: number;
  destLng: number;
  distanceKm: number;
  estimatedMinutes: number;
  busFareNgn: number;
  shareFareNgn: number;
  luxuryFareNgn: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RideBooking {
  id: string;
  riderId: string;
  riderName: string;
  riderUniversity: string;
  riderVerified: boolean;
  driverId?: string;
  driverName?: string;
  vehiclePlate?: string;
  routeId: string;
  originName: string;
  destName: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  vehicleType: VehicleType;
  seatsBooked: number;
  fareNgn: number;
  discountNgn: number;
  finalFareNgn: number;
  boardingPin: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: RideStatus;
  driverLat?: number;
  driverLng?: number;
  isSplit: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FareSplit {
  id: string;
  rideId: string;
  creatorId: string;
  creatorName: string;
  participantEmail: string;
  participantUid?: string;
  amountNgn: number;
  status: 'pending' | 'paid' | 'declined';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorTier: string;
  action: string;
  targetId: string;
  details: string;
  createdAt?: unknown;
}
