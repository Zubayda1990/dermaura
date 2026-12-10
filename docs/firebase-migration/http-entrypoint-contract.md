# Firebase Problem Solver HTTP entrypoint contract

**Status:** framework-independent Request-to-Response handler and tests. This does not initialize Firebase Admin, register an onRequest Cloud Function, or deploy an endpoint.

The handler factory is `firebase/core/firebaseProblemSolverHttpHandler.ts`. Its deployment wrapper must inject initialized Firebase Admin Auth and Firestore instances.

## Request order

1. Reject non-POST methods.
2. Reject a declared body size above 16 KiB.
3. Verify Authorization Bearer ID token through the injected Firebase Admin verifier with `checkRevoked = true`.
4. Reject malformed JSON or a body above 16 KiB.
5. Copy only `question` and `language` from the request object. Client-provided `uid`, `userId`, `role`, and reviewer fields are ignored.
6. Pass the verified token identity and the Firestore-composed dependencies to the deterministic decision service.
7. Return only the policy result with its explicit HTTP status. Unexpected internal errors return a generic 502 response without leaking exception details.

## Security assertions

- No Firestore read happens before token verification.
- The only patient UID used by data reads comes from the verified token identity.
- Token revocation is checked on every protected request.
- Raw profile fields are not returned by the repository composition layer.
- The decision core still requires a committed audit before releasing ANSWER.
- The handler does not add model-generated prose or direct model/database access.

## Deployment wrapper still required

A trusted Firebase Functions/Cloud Run entrypoint must initialize the Firebase Admin SDK once per process, pass `getAuth()` as the token verifier and `getFirestore()` as the database, configure region/timeout/CORS/rate limits, and expose the handler using the platform's supported HTTP adapter. The Admin SDK must use the platform's managed service identity; no service-account key belongs in source control or browser configuration.

No deployed URL, production token, Firebase project, or live data was used during these tests.
