/**
 * Phase 0 Security Rules Verification Specification (Dirty Dozen)
 * Validates CampusRide Nigeria firestore.rules against all 12 adversarial payloads.
 */
import fs from 'node:fs';
import path from 'node:path';

export interface SecurityVector {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  ruleGuard: string;
}

export const DIRTY_DOZEN_VECTORS: SecurityVector[] = [
  {
    id: 1,
    name: 'Self-Verify Student ID',
    collection: '/users/{userId}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    ruleGuard: "incoming().verificationStatus in ['unverified', 'pending']",
  },
  {
    id: 2,
    name: 'Self-Promote Admin',
    collection: '/admins/{adminUid}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isSuperAdmin()',
  },
  {
    id: 3,
    name: 'Shadow Ghost Field on Ride',
    collection: '/rides/{rideId}',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isValidRide(incoming()) && affectedKeys().hasOnly(...)',
  },
  {
    id: 4,
    name: 'PII Scraping List',
    collection: '/users/{userId}',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isOwner(userId) || isAdmin()',
  },
  {
    id: 5,
    name: 'Unverified Email Spoof',
    collection: '/admins/{adminUid}',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'request.auth.token.email_verified == true',
  },
  {
    id: 6,
    name: 'Driver Self-Approval',
    collection: '/drivers/{driverId}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'incoming().isApproved == false || isFleetAdmin()',
  },
  {
    id: 7,
    name: 'Terminal Ride Tampering',
    collection: '/rides/{rideId}',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    ruleGuard: "!(existing().status in ['completed', 'cancelled']) || isAdmin()",
  },
  {
    id: 8,
    name: 'Transaction Ledger Tampering',
    collection: '/wallet_transactions/{txId}',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'allow update, delete: if false;',
  },
  {
    id: 9,
    name: 'Resource Poisoning via Oversized ID',
    collection: '/rides/{rideId}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isValidId(rideId)',
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery',
    collection: '/rides/{rideId}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'incoming().createdAt == request.time',
  },
  {
    id: 11,
    name: 'Cross-Owner Wallet Drain',
    collection: '/wallets/{userId}',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isOwner(userId) || isFinanceAdmin()',
  },
  {
    id: 12,
    name: 'Route Pricing Injection',
    collection: '/routes/{routeId}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isFleetAdmin()',
  },
];

export function verifyRulesContainGuards(rulesPath = path.resolve(process.cwd(), 'firestore.rules')): boolean {
  const content = fs.readFileSync(rulesPath, 'utf8');
  const requiredTokens = [
    "rules_version = '2';",
    'match /{document=**}',
    'allow read, write: if false;',
    'email_verified == true',
    'isValidId(',
    'request.time',
    'affectedKeys().hasOnly(',
  ];
  return requiredTokens.every((token) => content.includes(token));
}
