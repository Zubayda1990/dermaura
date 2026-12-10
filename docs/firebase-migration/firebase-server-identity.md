# Firebase server-side identity policy

**Status:** framework-independent policy and unit tests only. This is not a deployed Firebase Function and does not verify signatures by itself.

The production adapter must inject Firebase Admin Auth's `verifyIdToken(idToken, true)` implementation. The `true` argument requires revocation checking.

## Identity contract

- Accept only an `Authorization: Bearer <Firebase ID token>` header.
- Derive UID, email, email verification, issue time, authentication time, and expiry from the Admin-verified token.
- Read the clinic role only from the server-issued `clinic_role` custom claim. Missing or unknown values default to `patient`.
- Read `reviewer_disciplines` only when the verified role is `reviewer`.
- Ignore request-body roles, query parameters, and client-writable Firestore profile fields.
- Return the same `UNAUTHENTICATED` outcome for malformed, invalid, expired, or revoked tokens.

## Server-side claim issuance

A future trusted server adapter may set custom claims only after an approved administrative process. The browser must never write `clinic_role` or `reviewer_disciplines`. A reviewer claim is not a substitute for the existing independently verified credential and multidisciplinary decision workflow.

## Before production use

Implement and deploy the Firebase Admin adapter, role issuance/revocation audit, Base44 server-function replacements, emulator tests for patient/reviewer/admin isolation, and staging tests for revoked sessions, MFA, password reset, account deletion, and cross-account access. No claims are issued and no production identity migration is performed by this policy module.
