# Firebase migration — Phase 1 foundation

**Status:** foundation only; no production cutover.  
**Source baseline:** feat/firebase-migration-aistudio at e001923fa7860c82e6dc41bf65c5c79bba4052b7.  
**Working branch:** feat/firebase-phase1-foundation.

## What this phase changes

- Adds a pure, testable validator for Firebase web-app configuration.
- Adds a backend-provider value validator; the live app is not yet wired to switch providers.
- Adds Firebase CLI configuration and deny-all Firestore and Storage rules.
- Adds a dependency-free Node preflight check and a repository inventory.

## What this phase does not change

- It does not initialize Firebase in the running app.
- It does not replace Base44 authentication, entities, serverless functions, or agent runtime.
- It does not connect a Firebase project, create cloud resources, deploy rules, or migrate user data.
- It does not make KnowledgeClaim, KnowledgeEntry, or ConditionMatrixRecord eligible for retrieval.
- It does not alter main, merge PR #71/#72, or grant additional GitHub permissions.

## Configuration contract

The firebase.env.example file contains the public Firebase web-app configuration keys. These identifiers are not server secrets. Never put a service-account private key, Gemini API key, or other server credential into a VITE_* variable.

The provider validator accepts base44 or firebase and defaults an empty value to base44. This helper is not connected to application startup yet. Do not switch the app to Firebase until all gates below pass.

## Migration gates before any patient-facing cutover

1. **Identity and access:** implement Firebase Authentication, role claims, session lifecycle, account deletion, MFA/step-up where required, and server-derived identity. Never trust a role, user id, reviewer name, or credential sent by the browser.
2. **Tenant isolation:** define owner-scoped document paths and Firestore rules; test cross-user reads/writes with the Firebase Emulator Suite. Current rules intentionally deny all access.
3. **Governed data:** migrate schemas and protected writes. Reviewer credentials, claim review decisions, review logs, source verification, approval status, and audit events must remain server-only and auditable.
4. **Retrieval:** port getGovernedKnowledge eligibility and central answer gates before patient-facing retrieval. Legacy KnowledgeEntry and unreviewed ClinicalEntry must remain excluded under AGENTS.md.
5. **Functions:** port each Base44 function to authenticated Cloud Functions or Cloud Run endpoints with input schemas, idempotency, logging, rate limits, and authorization tests.
6. **Agent:** port the deterministic decision gateway and zabella_code_problem_solver contract. No browser-side API key, direct model-to-database access, Drive search, or unreviewed evidence retrieval.
7. **External services:** replace Google Drive, Sheets, Stripe, and other integrations with server-side secrets and least-privilege scopes. Preserve restricted Drive intake.
8. **Data migration:** use a reviewed, repeatable migration with counts, checksums, quarantine rules, dry-run, rollback, and no silent approval promotion.
9. **Verification:** run unit, integration, security-rules emulator, build, lint, type checks, and authenticated end-to-end tests on staging before changing the production provider.

## Current hard blockers

- src/api/base44Client.js creates the Base44 SDK client directly; src/lib/AuthContext.jsx calls Base44 public-settings and auth endpoints.
- The frontend directly references 22 Base44 entity types.
- There are 15 Base44 function directories. Browser invocation sites also refer to create-checkout-session and delete-account, for which no matching source directory exists in this snapshot. Locate their authoritative implementation before porting.
- Base44 managed agent/AI Gateway and Drive/Sheets integrations have no drop-in Firebase equivalent in this repository.
- AGENTS.md records a known governance discrepancy: getReviewedKnowledge and getClinicalEvidence must be re-audited so legacy KnowledgeEntry is not released based only on status/source title/page locator without the formal current-round credentialed decision ledger.

## Preflight

Run:

    npm run test:migration-preflight

This validates configuration parsing and the deny-all baseline. It does not prove deployed Firebase security or replace emulator tests.
