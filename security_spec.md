# Security Specification — CampusRide Nigeria

## 1. Data Invariants
1. **Master Gate & Default Deny**: All collections are closed by default (`match /{document=**} { allow read, write: if false; }`). Every operation requires `request.auth != null && request.auth.token.email_verified == true`.
2. **PII Isolation**: User profiles (`/users/{userId}`) containing `email`, `phone`, `matricNumber`, and `emergencyContact` are readable and listable only by the document owner (`request.auth.uid == userId`) or an active RBAC administrator (`isAdmin()`).
3. **Anti-Self-Elevation**: Standard users cannot write to `/admins/{adminUid}`, cannot set `verificationStatus: 'verified'` on `/users/{userId}`, and cannot set `isApproved: true` on `/drivers/{driverId}`. Only verified RBAC admins (`super_admin`, `verification_officer`, `fleet_ops`) can grant those privileges.
4. **Terminal State Locking**: Rides reaching `'completed'` or `'cancelled'` and fare splits reaching `'paid'` or `'declined'` cannot be modified by riders or drivers (only `isAdmin()` may intervene for dispute resolution).
5. **Immutable Audit & Transaction Ledgers**: `/wallet_transactions` and `/audit_logs` are append-only (`allow update, delete: if false;`).
6. **Temporal Integrity & Path Hardening**: Every document ID path variable is guarded by `isValidId()`, and `createdAt`/`updatedAt` must equal `request.time` on creation/update (`createdAt` is immutable after creation).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Verify Student ID**: Rider creates `/users/{uid}` with `verificationStatus: "verified"`. Expected: `PERMISSION_DENIED`.
2. **Self-Promote Admin**: Non-admin user writes `/admins/{uid}` with `tier: "super_admin"`. Expected: `PERMISSION_DENIED`.
3. **Shadow Ghost Field on Ride**: Rider updates `/rides/{rideId}` with `affectedKeys` including `isFreeOverride: true`. Expected: `PERMISSION_DENIED`.
4. **PII Scraping List**: Non-admin user queries `collection(db, 'users')` without matching `uid`. Expected: `PERMISSION_DENIED`.
5. **Unverified Email Spoof**: Request with `email: "sulaimanmuheeb4@gmail.com"` and `email_verified: false`. Expected: `PERMISSION_DENIED`.
6. **Driver Self-Approval**: Driver creates `/drivers/{uid}` with `isApproved: true`. Expected: `PERMISSION_DENIED`.
7. **Terminal Ride Tampering**: Rider updates `/rides/{rideId}` when existing `status == "completed"` back to `"requested"`. Expected: `PERMISSION_DENIED`.
8. **Transaction Ledger Tampering**: User attempts `updateDoc` or `deleteDoc` on `/wallet_transactions/{txId}`. Expected: `PERMISSION_DENIED`.
9. **Resource Poisoning via Oversized ID**: Write to `/rides/` with 300-character document ID containing `$` symbols. Expected: `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: Create `/rides/{rideId}` with backdated `createdAt: "2020-01-01T00:00:00Z"`. Expected: `PERMISSION_DENIED`.
11. **Cross-Owner Wallet Drain**: User A attempts to update `/wallets/{userB}` balance. Expected: `PERMISSION_DENIED`.
12. **Route Pricing Injection**: Non-admin student attempts to create or update `/routes/{routeId}` with `busFareNgn: 1`. Expected: `PERMISSION_DENIED`.
