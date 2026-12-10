# Firebase Functions v2 entrypoint

**Status:** source wrapper and CI build are configured on the migration feature branch. No Firebase project has been selected, no Emulator Suite run has been completed, and nothing has been deployed.

## Runtime package

The isolated package in `firebase/functions` uses pinned direct dependencies:

- `firebase-functions@7.4.0`
- `firebase-admin@14.6.0`
- Node.js 22 runtime

It compiles the shared deterministic agent and repository code into the package's `lib/` directory. The frontend root package and its Base44 dependencies are not modified.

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

## Local setup

1. Install the isolated runtime dependencies: `npm --prefix firebase/functions install`.
2. Set `ZABELLA_FUNCTION_REGION` to the exact Firestore region in the local Firebase Functions environment file. Do not use a guessed region.
3. Start Authentication, Firestore, and Functions emulators with a demo project ID, for example: `firebase emulators:start --only auth,firestore,functions --project demo-zabella`.
4. Do not point the emulator at production data. Use synthetic test accounts and records only.

The repo's CI workflow installs the isolated package, audits its dependency tree, and compiles the Functions source. That compile check is not an Emulator Suite integration test.

## Still required before any deploy or frontend cutover

- Select and verify the Firebase project ID and Firestore region.
- Generate and commit the Functions package lockfile after a successful dependency resolution.
- Run Auth/Firestore/Functions Emulator Suite integration tests, including revoked tokens, cross-user isolation, create-only audit writes, and response privacy.
- Configure exact CORS origins, App Check, request rate limits, observability, least-privilege runtime identity, and budget alerts.
- Complete authenticated staging tests before changing the app's provider or Assistant route.
- Keep Base44 as the active production backend until the human-approved cutover checklist is complete.

No deployment URL, patient record, production Firebase resource, or credential is included here.
