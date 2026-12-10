# Firebase Functions v2 entrypoint

**Status:** source wrapper, dependency lock generation, and Firestore Emulator integration checks are configured on the migration feature branch. No Firebase project has been selected, and nothing has been deployed.

## Runtime package

The isolated package in `firebase/functions` uses pinned direct dependencies:

- `firebase-functions@7.4.0`
- `firebase-admin@14.6.0`
- Firebase CLI `firebase-tools@15.39.0` for local/CI emulator workflows only
- Node.js 22 runtime

It compiles the shared deterministic agent and repository code into the package's `lib/` directory. The frontend root package and its Base44 dependencies are not modified.

The Firebase Admin dependency graph is kept on Node 22-compatible stable Realtime Database packages through explicit npm overrides: `@firebase/database-compat@2.1.7` and `@firebase/util@1.15.3`. The package lock must preserve these resolved versions.

The Firebase CLI is a development dependency used only to start the local emulator. It is not deployed with the function. CI therefore runs `npm audit --omit=dev` for the Functions package to audit the exact runtime dependency graph that is deployed. The CLI's separate development dependency tree has had audit advisories in the examined 15.39/14.23 resolution graphs; those findings are not silently reported as clean. Keep the CLI pinned, use it only in the isolated CI/emulator workflow, and review its development-tool audit findings separately when updating it.

## Exported HTTPS function

`problemSolverAgent` is a Firebase Functions v2 `onRequest` endpoint. The module initializes Firebase Admin once per process using Application Default Credentials supplied by the platform; no service-account JSON or private key is stored in the repository.

The adapter injects:

- Firebase Admin Auth `verifyIdToken(token, true)` as the identity verifier.
- Firebase Admin Firestore as the server-side repository adapter.

The HTTP core continues to enforce POST-only requests, a 16 KiB body limit, revocation-aware bearer-token validation before reads, server-derived UID, and generic error responses. It ignores client-provided UID and role fields.

## Runtime guardrails

- The function requires `ZABELLA_FUNCTION_REGION` as a Firebase parameter. Set it to the actual Firestore database region; it has intentionally no default.
- `maxInstances` is capped at 3, concurrency at 10, timeout at 30 seconds, and memory at 512 MiB to provide conservative initial resource bounds.
- Platform invocation is public so a browser can reach the HTTPS endpoint; the application-level Firebase ID-token check remains mandatory for every request.
- CORS is disabled. Do not enable wildcard CORS. Before connecting the frontend, configure the exact deployed application origins and verify the preflight behavior.
- Rate limiting, App Check enforcement, IAM least-privilege service-account assignment, monitoring/alerting, and production secret/configuration review remain deployment blockers.
- Firestore and Storage client rules remain deny-all. The Admin SDK bypasses Firestore Security Rules, so server authorization and verified-UID path scoping remain mandatory.

## Emulator tests

The CI workflow generates and uploads the isolated Functions package lock, then uses `npm ci` against that exact lock during the job. It starts the Firestore Emulator with a demo project ID and runs integration tests against synthetic data only.

The integration suite verifies:

- the Admin repository reads the latest profile from the authenticated user's own nested path;
- user-owned factor and symptom logs remain isolated by verified UID;
- audit traces use Firestore create-only semantics and duplicate IDs are rejected;
- unauthenticated client REST reads are rejected by the repository's deny-all Firestore rules.

These emulator tests do not prove deployed IAM, App Check, Firebase Auth revocation, production CORS, or a live end-to-end Assistant route. Those remain separate staging requirements.

## Still required before any deploy or frontend cutover

- Review and commit the generated Functions package lockfile.
- Select and verify the Firebase project ID and Firestore region.
- Add Auth/Functions emulator integration tests for revoked-token requests and HTTPS response privacy.
- Configure exact CORS origins, App Check, request rate limits, observability, least-privilege runtime identity, and budget alerts.
- Complete authenticated staging tests before changing the app's provider or Assistant route.
- Keep Base44 as the active production backend until the human-approved cutover checklist is complete.

No deployment URL, patient record, production Firebase resource, or credential is included here.
