# Firebase migration — Phase 1 foundation

**Status:** foundation and Functions v2 source wrapper with Firestore Emulator integration tests; no production cutover.  
**Source baseline:** feat/firebase-migration-aistudio at e001923fa7860c82e6dc41bf65c5c79bba4052b7.  
**Working branch:** feat/firebase-phase1-foundation.

## Completed in this branch

- Added a pure, testable validator for Firebase web-app configuration.
- Centralized all client-side Base44 authentication calls behind `src/lib/authService.js`; the current adapter remains Base44-only, so login/session behavior is unchanged while a Firebase adapter is prepared.
- Added adapter contract tests and an auth-facade preflight that checks source files for direct client-side Base44 auth calls.
- Added a backend-provider value validator; the live app is not wired to switch providers.
- Added Firebase CLI configuration and deny-all Firestore and Storage rules.
- Added a dependency-free Firebase migration preflight and an inventory of the 37 Base44 entity schemas and 15 backend function directories.
- Hardened patient retrieval so the legacy KnowledgeEntry collection is no longer released through getReviewedKnowledge or getClinicalEvidence.
- Added a framework-independent Firebase identity policy requiring a verified UID, revocation checking through the injected Admin verifier, and server-issued role claims.
- Added a deterministic Firebase Problem Solver core with injected repository and audit ports; it reuses the existing decision policy without a Base44 or Firebase SDK dependency.
- Added a Firestore Admin data adapter for user-owned profile/log subcollections, server-only knowledge/reviewer collections, and create-only append-only audit traces.
- Added a Request/Response HTTP handler that checks Firebase ID-token revocation before reading the body, derives UID only from the verified token, ignores client-supplied identity fields, and caps request payloads.
- Added a Firebase Functions v2 HTTPS wrapper that initializes Firebase Admin with platform Application Default Credentials and injects Auth and Firestore into the tested HTTP handler.
- Isolated the Functions runtime dependencies from the frontend package and pinned the direct Firebase SDK versions.
- Added a Node 22-compatible override for Firebase Realtime Database compatibility dependencies to remove the transitive Node 24 engine mismatch.
- Registered the Functions codebase and local Auth/Firestore/Functions emulator ports in firebase.json; the required Functions region is an explicit parameter with no guessed default.
- Added CI generation and artifact retention for the Functions package lock, followed by clean locked installation and dependency auditing.
- Added Firestore Emulator integration tests for owner-path isolation, latest-profile reads, create-only audit traces, and client denial under the current deny-all rules.
- Extended CI to build the Functions package, run the Firestore Emulator integration suite, and run the existing application checks.

## Agent-runtime contract

The current code-owned agent request flow and its migration contract are documented in [agent-runtime-contract.md](agent-runtime-contract.md). The Firebase decision core and Functions v2 endpoint follow those policy gates, but they are not connected to the live Assistant route.

## Firebase server HTTP handler

- The framework-independent handler remains in `firebase/core/firebaseProblemSolverHttpHandler.ts`.
- The deployed-platform adapter source is in `firebase/functions/src/index.ts`; it initializes Firebase Admin once and injects the Auth and Firestore SDK instances.
- The endpoint is exported as `problemSolverAgent` through Firebase Functions v2 `onRequest`.
- It ignores client-supplied UID fields, checks revoked Firebase ID tokens before reading the body, and preserves the 16 KiB input boundary.
- The runtime requires `ZABELLA_FUNCTION_REGION`; this must match the actual Firestore database region.
- CORS is disabled until the real application origin is known. Rate limiting, App Check, least-privilege runtime identity, and production monitoring still require implementation and verification.
- The Functions package is isolated under `firebase/functions`; the Base44 frontend package is not changed by the server dependency additions.
- The endpoint is not deployed and is not connected to the live Assistant route.

See [functions-v2-entrypoint.md](functions-v2-entrypoint.md) for its runtime contract, setup, and remaining blockers.

## What has not been migrated

- Firebase is not the active backend. Base44 remains the live provider and the default provider.
- No Firebase project ID, deployed endpoint, service identity, live Firebase resource, or production secret has been configured.
- No Authentication or Firestore data has been migrated. No patient or knowledge records have been copied.
- The Firestore Emulator integration suite is defined in CI and uses synthetic data. It does not emulate a production deployment or replace authenticated staging tests.
- The Functions package lock is generated in CI and uploaded as a short-lived artifact pending review and commit to this branch.
- No KnowledgeClaim, KnowledgeEntry, or ConditionMatrixRecord has been newly approved or made patient-eligible.
- main was not changed, PR #71/#72 were not merged, and no GitHub permissions were changed.

## Retrieval safety change

Legacy KnowledgeEntry has no formal current-round credentialed reviewer-decision ledger linked to an approved KnowledgeClaim. Therefore source-title matching, a verified source identity, a page locator, or an old review_status value cannot authorize patient release.

- getReviewedKnowledge now returns an empty entries array for authenticated users.
- getClinicalEvidence now returns selector options from legacy ClinicalEntry only and an empty advice-grade entries array.
- getGovernedKnowledge remains the sole patient-facing knowledge retrieval gate for KnowledgeClaim and continues to require the current credential/evidence review checks.
- Personalized analysis stops before the LLM when no reviewed clinical rows match. This intentionally withholds personalized output until an appropriate reviewed clinical-row model exists.

## Hard blockers before Firebase cutover

1. Review and commit the generated Functions package lockfile; do not replace it with a hand-authored or partial lock.
2. Select and verify the Firebase project ID and Firestore database region.
3. Add Auth/Functions emulator tests for revocation-aware authentication and HTTPS response privacy.
4. Configure exact CORS origins, App Check, request rate limits, observability, least-privilege runtime identity, and budget alerts.
5. Implement Firebase Authentication, role claims, session lifecycle, account deletion, MFA/step-up where required, and server-derived identity.
6. Define tenant-owned document paths and Firestore security rules; test cross-user access with the Firebase Emulator Suite. Current rules deny all client access.
7. Port governed claims, reviewer credentials, decision history, source verification, and audit writes as server-only protected operations.
8. Port each of the 15 Base44 function directories to authenticated server endpoints with explicit input schemas, idempotency, logging, rate limits, and authorization tests.
9. Locate the authoritative implementations for create-checkout-session and delete-account; their matching source directories are absent from this repository snapshot.
10. Port Drive, Sheets, Stripe, and AI Gateway integrations using server-side secrets and least-privilege scopes.
11. Create a repeatable, checked, reversible migration for any approved data. Never promote pending, quarantined, or legacy material during import.
12. Complete unit, integration, emulator security-rules, build, lint, type-check, and authenticated staging end-to-end tests before changing the production provider.

## Preflight commands

    node scripts/firebase-migration-preflight.mjs
    node scripts/governance-boundary-preflight.mjs

These source-level checks do not prove deployed Firebase security or replace Firebase Emulator Suite and authenticated staging tests.
