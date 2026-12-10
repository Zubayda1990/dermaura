# Firebase migration — Phase 1 foundation

**Status:** foundation only; no production cutover.  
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
- Added tests for unauthenticated requests, early safety gates, personal-context ownership, legacy-evidence exclusion, retrieval failure, audit-write failure, Firestore Admin query paths, append-only audit behavior, and HTTP identity/payload boundaries.

## Agent-runtime contract

The current code-owned agent request flow and its migration contract are documented in [agent-runtime-contract.md](agent-runtime-contract.md). The new Firebase decision core follows the same policy gates and audit-release rules, but it is not wired to an HTTP endpoint or the live assistant.

## Firebase server HTTP handler

- Added `firebase/core/firebaseProblemSolverHttpHandler.ts`, which verifies a Firebase bearer token with revocation checking before reading the request body.
- The handler ignores client-supplied UID fields and passes only the verified token identity to the deterministic decision core.
- It limits the JSON payload, rejects non-POST and malformed requests, and returns generic server errors without exposing internal exceptions.
- The handler composes the Firestore Admin data port and deterministic agent service, but still requires an initialized Firebase Admin Auth and Firestore instance supplied by a trusted deployment wrapper.
- It is not deployed and is not connected to the live Assistant route.

## What has not been migrated

- Firebase is not initialized by the running application.
- Base44 remains the active backend and default provider.
- Firebase Authentication, Firestore repositories, Cloud Functions, agent orchestration, Drive/Sheets, Stripe, and account deletion are not ported.
- The HTTP handler and repository adapter still require a trusted Firebase Functions/Cloud Run deployment wrapper that initializes and injects Firebase Admin Auth and Firestore.
- No Firebase Admin or Firebase Functions dependency, server runtime configuration, project ID, service identity, Emulator Suite, or deployment has been added.
- No Firebase project or cloud resources have been connected, deployed, or populated.
- No user or knowledge data has been copied.
- No KnowledgeClaim, KnowledgeEntry, or ConditionMatrixRecord has been newly approved or made patient-eligible.
- main was not changed, PR #71/#72 were not merged, and no new GitHub permissions were granted.

## Server-side agent port contracts

- The deterministic decision core is described in [agent-runtime-contract.md](agent-runtime-contract.md).
- The Firestore Admin query paths and append-only trace adapter are described in [firestore-agent-repository-contract.md](firestore-agent-repository-contract.md) and [firestore-admin-data-adapter.md](firestore-admin-data-adapter.md).
- The HTTPS authentication and request boundary is described in [http-entrypoint-contract.md](http-entrypoint-contract.md).
- These are tested server-side building blocks only. The live Assistant still calls Base44 and no Firebase deployment wrapper is registered.

## Retrieval safety change

Legacy KnowledgeEntry has no formal current-round credentialed reviewer-decision ledger linked to an approved KnowledgeClaim. Therefore source-title matching, a verified source identity, a page locator, or an old review_status value cannot authorize patient release.

- getReviewedKnowledge now returns an empty entries array for authenticated users.
- getClinicalEvidence now returns selector options from legacy ClinicalEntry only and an empty advice-grade entries array.
- getGovernedKnowledge remains the sole patient-facing knowledge retrieval gate for KnowledgeClaim and continues to require the current credential/evidence review checks.
- Personalized analysis stops before the LLM when no reviewed clinical rows match. This intentionally withholds personalized output until an appropriate reviewed clinical-row model exists.

## Hard blockers before Firebase cutover

1. Add the Firebase Functions/Cloud Run deployment wrapper and initialize Firebase Admin with the platform-managed service identity; configure functions source, region, timeouts, CORS, rate limits, and secrets without committing credentials.
2. Implement Firebase Authentication, role claims, session lifecycle, account deletion, MFA/step-up where required, and server-derived identity.
2. Define tenant-owned document paths and Firestore security rules; test cross-user access with the Firebase Emulator Suite. Current rules deny all access.
3. Port governed claims, reviewer credentials, decision history, source verification, and audit writes as server-only protected operations.
4. Port each of the 15 Base44 function directories to authenticated server endpoints with explicit input schemas, idempotency, logging, rate limits, and authorization tests.
5. Locate the authoritative implementations for create-checkout-session and delete-account; their matching source directories are absent from this repository snapshot.
6. Port the deterministic decision gateway and zabella_code_problem_solver contract without browser secrets or direct model-to-database access.
7. Replace Drive, Sheets, Stripe, and AI Gateway integrations using server-side secrets and least-privilege scopes.
8. Create a repeatable, checked, reversible migration for any approved data. Never promote pending, quarantined, or legacy material during import.
9. Complete unit, integration, emulator security-rules, build, lint, type-check, and authenticated staging end-to-end tests before changing the production provider.

## Preflight commands

    node scripts/firebase-migration-preflight.mjs
    node scripts/governance-boundary-preflight.mjs

These source-level checks do not prove deployed Firebase security or replace the Firebase Emulator Suite and authenticated staging tests.
