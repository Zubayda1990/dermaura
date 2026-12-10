# Firebase Functions v2 entrypoint

**Status:** source wrapper with Auth, Firestore, and Functions Emulator integration tests configured on the migration feature branch. No Firebase project has been selected, and nothing has been deployed.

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

The CI workflow generates and uploads the isolated Functions package lock, then uses `npm ci` against that exact lock during the job. It starts a demo project with the Auth, Firestore, and Functions emulators and uses synthetic accounts and records only.

The integration suite verifies:

- an invalid token is rejected by the actual HTTPS Functions emulator endpoint;
- a synthetic user created through the Auth Emulator can invoke the endpoint and receives the deterministic no-evidence outcome with a committed audit trace;
- a client-supplied UID and role do not change the verified identity;
- a sentinel profile stored under a spoofed UID is not read when the authenticated user's own profile is absent;
- the same ID token is rejected after its refresh tokens are revoked through the Auth Emulator;
- Firestore Admin repository reads remain within the verified user's nested paths;
- audit traces use Firestore create-only semantics and duplicate IDs are rejected;
- unauthenticated client REST reads are rejected by the repository's deny-all Firestore rules.

Auth Emulator tokens are emulator-only unsigned test tokens. This confirms the application-level flow against local emulators; it is not proof of production token signing, IAM, App Check, production CORS, or a live deployment.

## Still required before any deploy or frontend cutover

- Review and commit the generated Functions package lockfile.
- Select and verify the Firebase project ID and Firestore region.
- Configure exact CORS origins, App Check, request rate limits, observability, least-privilege runtime identity, and budget alerts.
- Complete authenticated staging tests with production Firebase Authentication before changing the app's provider or Assistant route.
- Keep Base44 as the active production backend until the human-approved cutover checklist is complete.

No deployment URL, patient record, production Firebase resource, or credential is included here.
