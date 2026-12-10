# Authentication migration contract

## Current state

All browser-side authentication method calls are routed through `src/lib/authService.js`. The active adapter is deliberately Base44-only. This is an isolation layer, not a Firebase sign-in implementation. The existing Base44 login, registration OTP, Google OAuth, custom MFA, reset-password, session, and logout behavior remains unchanged.

## Contract surface

- `me()` and `isAuthenticated()`: resolve the current session.
- `loginViaEmailPassword(email, password)` and `loginWithProvider(provider, returnTo)`: sign-in.
- `register({ email, password })`, `verifyOtp({ email, otpCode })`, and `resendOtp(email)`: registration and email verification.
- `setToken(accessToken)`: receives an access token returned by the current Base44 MFA exchange.
- `resetPasswordRequest(email)` and `resetPassword({ resetToken, newPassword })`: password recovery.
- `logout(returnTo?)` and `redirectToLogin(returnTo)`: session termination and login navigation.

## Firebase server-side identity boundary\n\nThe framework-independent, fail-closed identity policy is documented in [firebase-server-identity.md](firebase-server-identity.md). It requires a production adapter to use Firebase Admin token verification with revocation checking; the policy is not deployed or used to switch the app.\n\n## Firebase blockers

Firebase Authentication cannot be enabled by changing a frontend provider flag alone:

1. Existing Base44 server functions validate Base44 sessions with `createClientFromRequest(req)` and `base44.auth.me()`. They will not automatically accept Firebase ID tokens.
2. The current app reads app-public settings from the Base44 public API before checking the signed-in user.
3. Current user roles (including the reviewer/admin boundary) are represented by Base44 user data. Firebase roles must be issued as server-controlled custom claims after a verified administrative process; never trust a client-writable Firestore profile field.
4. Registration uses Base44 email OTP. A Firebase implementation must explicitly design email verification and account activation; it cannot assume the OTP APIs are interchangeable.
5. Base44 implements custom MFA endpoints and grants. Firebase MFA enrollment and sign-in need a separately designed migration and recovery flow.
6. Account deletion, OAuth callback handling, return-to URLs, session revocation, and MFA step-up must be migrated and tested before switching.

## Cutover requirements

- Implement Firebase Authentication with the modular Web SDK and server-side token verification.
- Create a backend session/identity boundary that derives UID, verified email, role claims, and reviewer privileges from verified tokens.
- Port every backend endpoint that currently assumes a Base44 token, or retain a deliberate server-mediated compatibility boundary until each endpoint has moved.
- Keep privileged role issuance and credential verification in a trusted server environment using the Admin SDK; never expose service-account keys or privileged claims in browser code.
- Add emulator-backed tests for unauthenticated, patient, admin, reviewer, expired-session, revoked-session, and cross-account access.
- Complete authenticated staging tests for sign-in, registration, email verification, MFA, password recovery, logout, account deletion, and all protected pages.
- Switch the active provider only after the Base44 and Firebase identity contracts have a verified transition plan and rollback.

## Preflight

`npm run test:auth-facade-preflight` verifies that client-side authentication calls are centralized. It does not prove server token verification or a Firebase migration.
