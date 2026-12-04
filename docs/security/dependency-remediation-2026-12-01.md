# Dependency remediation record — 2026-12-01

> Status: proposed remediation in PR #46; not merged or deployed.
> Scope: semver-compatible dependency patches and removal of an unused direct dependency.
> Source baseline: `main` commit `ead985e19268dbab751f0a9a59ee8f23375dcf30`.
> Audit source: PR #44 full/production audit workflow and exact-lockfile checks tracked by Issue #42.

## Starting state

The original lockfile audit reported:

| Scope | Total entries | Moderate | High | Critical |
|---|---:|---:|---:|---:|
| Full dependency tree | 14 | 8 | 5 | 1 |
| Production dependency tree (`npm audit --omit=dev`) | 9 | 7 | 2 | 0 |

The counts are vulnerable package entries, not unique advisory IDs. Some entries represent the same dependency chain.

## Changes proposed on this branch

1. Removed direct dependency `react-quill@2.0.0`. Repository search found no application imports or runtime references; this also removes the vulnerable `quill@1.3.7` dependency chain.
2. Ran `npm audit fix --package-lock-only --ignore-scripts` without `--force`, then installed and validated the resulting exact lockfile with `npm ci`.
3. No dependency major migration was performed.

### Patched resolved packages

| Package | Original locked version | Remediation branch locked version |
|---|---:|---:|
| `@humanfs/node` | 0.16.7 | 0.16.8 |
| `brace-expansion` | 1.1.15 | 1.1.22 |
| `browserslist` | 4.28.1 | 4.29.6 |
| `cross-spawn` | 7.0.6 | 7.1.2 |
| `dompurify` | 3.4.11 | 3.5.0 |
| `fflate` | 0.8.2 | 0.8.3 |
| `follow-redirects` | 1.16.1 | 1.16.3 |
| `js-yaml` | 4.2.0 | 4.3.2 |
| `postcss-selector-parser` | 6.1.2 | 6.1.6 |
| `socket.io-parser` | 4.2.6 | 4.2.7 |

The direct dependency declaration for `react-quill` was removed from `package.json`; `quill` and `react-quill` are absent from the regenerated lockfile.

## Remaining advisories

The full and production-only audits now report **2 moderate entries, 0 high, 0 critical**. Both entries are the same React Router 6 dependency chain:

- `react-router@6.30.6`
- `react-router-dom@6.30.6`

Advisories:
- [GHSA-wrjc-x8rr-h8h6](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6) — open redirect via backslash in `Link` and `useNavigate`.
- [GHSA-337j-9hxr-rhxg](https://github.com/advisories/GHSA-337j-9hxr-rhxg) — SSR hydration constructor injection.

npm offers `react-router-dom@7.18.7` as a major-version fix. This branch deliberately does not perform that migration. The application uses Vite SPA declarative routing, so the SSR-hydration advisory is not currently the same execution mode; the open-redirect advisory still deserves route-input review. A separate React Router 7 migration must include route, authentication, history, and deep-link regression tests.

## Validation recorded before PR synchronization

The dependency-remediation workflow run [46679000255](https://github.com/Zubayda1990/dermaura/actions/runs/46679000255) completed successfully after regenerating the lockfile in the runner:

- `npm ci` — passed.
- `npm test` — passed.
- `npm run lint` — passed.
- `npm run build` — passed.
- Full dependency audit — 2 moderate, 0 high, 0 critical.
- Production dependency audit — 2 moderate, 0 high, 0 critical.
- The generated lockfile was committed as `fcaf2528e6f7dff5e844171427620c748dcedb11`.

The Governance hardening and Application CI workflows are being re-run against the final synchronized PR head separately. Their results must be checked before this PR is considered ready.

## Release controls

- This record belongs to PR #46 and its isolated branch.
- No merge to `main`, Base44 synchronization/publish, deployment, production data change, or forced dependency upgrade was performed.
- Keep the PR Draft until final-head checks and human review complete.
- Issue #42 remains open until the React Router residual risk is reviewed and accepted or the major migration is completed and validated.
