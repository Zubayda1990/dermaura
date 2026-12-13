# Zabella Project Memory

> **Purpose:** A durable, non-sensitive engineering handoff for coding sessions.
> **Authority:** `AGENTS.md` remains the single source of truth for project rules. This file records verified project state; it does not override governance or code.
> **Snapshot date:** 2026-12-03
> **Snapshot baseline:** default branch `main`, commit `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`
> **Current implementation branch:** `feat/central-problem-solver-rebased-dec03` — draft PR #65; not merged or published.

## 0. Latest verified handoff — 2026-12-03

- Latest verified GitHub `main` baseline: `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`.
- Central agent gateway work is isolated in draft [PR #65](https://github.com/Zubayda1990/dermaura/pull/65), based on that `main` SHA.
- PR #65 is not merged. No Base44 publish/deploy or live-revision confirmation has been performed for it.
- PR #38 is the stale predecessor: its head is diverged from current main and contains older overlapping product-screen and parser work. Do not merge PR #38 as-is.
- PR #65 introduces `runClinicProblemSolverAgent` (authenticated AI Gateway orchestration) and `runClinicProblemSolver` (deterministic decision policy), with `ProblemSolverTrace` audit and a client-side response release gate.
- The only no-evidence `ANSWER` path is a narrow, fixed source-conflict governance explanation with a distinct reason code and a committed audit. Scientific answers still require approved, traceable evidence.
- Product compatibility remains fail-closed until independently reviewed, source-linked product rules exist. The central patient path returns `CLARIFY` without invoking the old product-screen tool.
- PR #65 retires the legacy managed agent on the branch, disables anonymous access, removes its tools, and routes the Assistant UI through the authenticated gateway. New chat messages are session-only in the UI.
- Governance run 47173067061 failed because EVAL-003's updated medication-escalation contract conflicted with stale test expectations: the case still expected `INSUFFICIENT_EVIDENCE`, and a treatment-only reply was incorrectly expected to pass without professional referral. The test expectations were aligned in commits `e20f127` and `98636a3`; exact-head Governance run 47173235211 on `98636a3` passed all workflow steps.
- Locally, `npm test` passed (256 tests), `npm run lint` passed, and `npm run build` passed with existing configuration/style warnings. `npm run typecheck` still reports TypeScript errors; the workflow treats this repository-wide check as informational (`continue-on-error`).
- No patient, reviewer, knowledge, or production records were modified during this work.

### Release sequence still required

1. Obtain green Governance and Application CI on the latest PR #65 head.
2. Review backend authentication, evidence gating, AI Gateway tool invocation, and UI behavior.
3. Merge PR #65 only after explicit approval.
4. Synchronize/publish the reviewed configuration and functions to Base44 only with explicit approval.
5. Verify the actual live Base44 revision and run an authenticated synthetic end-to-end acceptance test; do not use real patient data for test fixtures.

## 1. Project identity

- Product: **Zabella Digital Clinic**, an evidence-governed AI skincare education product.
- Repository: `Zubayda1990/dermaura` (private).
- Default branch: `main`.
- Platform: Base44 application; the Base44 app has been identified as **DermAura**.
- Main application stack: React 18, Vite, Base44 JavaScript SDK, Base44 backend functions (Deno), Vitest, ESLint, and TypeScript checking over JavaScript where configured.
- The repository README states that the GitHub repository is connected to Base44 Builder and that repository pushes are reflected in the Builder. Treat branch writes as changes to the connected project. Do not publish or merge automatically.

## 2. Authority and operating rules

Read these files before coding:

1. `AGENTS.md` — primary shared authority for product safety, evidence governance, architecture, code practices, and release controls.
2. `README.md` — setup, Base44 workflow, environment requirements, and publishing instructions.
3. `CLAUDE.md` — Claude-specific entry point; it must remain consistent with `AGENTS.md`.
4. `PROJECT_MEMORY.md` — verified project state and handoff.
5. `DECISIONS.md` — recorded architecture decisions and rationale.

If this memory conflicts with live code, current Base44 state, or `AGENTS.md`, do not silently choose this file. Verify the source of truth, update this memory only after verification, and preserve the higher-priority governance rules.

## 3. Architecture map

### Frontend and agent entry points

- `src/api/base44Client.js` — shared Base44 SDK client.
- `src/pages/Assistant.jsx` — user-facing assistant conversation UI.
- `src/lib/agentLiveRun.js` — helper for running the live agent and tracking trace metadata.
- `src/lib/profileSession.js` — resolves and persists the current `SkinProfile` reference for the active user/session.
- `src/pages/Results.jsx` — displays assessment results and safety/evidence context.

### Agent configuration and backend functions

- The legacy managed agent is `zabella_clinic_advisor`; on the PR #65 branch its configuration is retired, has no tools, disables anonymous access, and has platform memory disabled. Do not route patient requests through this managed agent.
- `base44/functions/runClinicProblemSolverAgent/entry.ts` is the authenticated AI Gateway orchestration endpoint. It exposes exactly one permitted tool and returns only a validated central decision.
- `base44/functions/runClinicProblemSolver/entry.ts` is the deterministic decision gateway. It authenticates the caller, evaluates safety/context, invokes governed retrieval, and commits a `ProblemSolverTrace` before releasing an answer.
- `base44/functions/getGovernedKnowledge/entry.ts` is independently authenticated and callable directly by signed-in users. It allows only exact-`approved` `KnowledgeClaim` records with current credentialed multidisciplinary approval and verified source evidence. Conditional claims and all legacy `KnowledgeEntry` records are excluded at this endpoint.
- `base44/functions/record-review-action/index.ts` owns reviewer credential registration, independent verification, reviewer queue access, formal decisions, reopening, and status reconciliation. Direct client writes to reviewer credentials, review notes, and review logs are disabled by entity RLS.
- `base44/functions/getAgentContext/entry.ts` authenticates the requester, derives the user from `base44.auth.me()`, and queries the caller's own `SkinProfile`, `SkinFactorLog`, and `SymptomLog` records only when the central gateway needs personal context.
- The AI Gateway is an orchestration layer, not the source of patient-facing science. It is restricted to one central tool call and receives only the decision/trace result from that tool; deterministic formatting builds the patient reply.
- Other backend functions and entities must be inspected before changing behavior. Do not infer unlisted APIs or schemas.

### Existing data entities relevant to personalization

- `SkinProfile` — includes skin profile/intake fields and sensitive fields such as medical history, medications, allergies, scan image URL, assessment results, and routine data.
- `SymptomLog` — user-reported symptom observations.
- `SkinFactorLog` — user-recorded contextual factors.
- Existing profile and log records are not interchangeable with consent-based preference memory.

## 4. Agent evidence and safety contract

The current agent configuration requires the following:

- Use `getGovernedKnowledge` for factual skincare evidence; do not use general model knowledge, web results, direct entity reads, or memory as substitutes for reviewed evidence.
- Only records with normalized status exactly `approved` can support factual answers. Conditional claims remain blocked until a trusted, record-specific applicability evaluator exists; a central-agent-only filter is insufficient because authenticated users can invoke the retrieval function directly.
- Preserve the distinct decision outcomes: `ANSWER`, `CLARIFY`, `INSUFFICIENT_EVIDENCE`, and `ESCALATE`.
- Do not diagnose, prescribe, recommend medication changes, or present a skin scan as disease confirmation.
- Escalate potentially serious, worsening, or unusual symptoms to an appropriate healthcare professional.
- Temporal observations are associations only, not causes or diagnoses.
- Never weaken evidence gating, reviewer requirements, authentication, authorization, or audit controls for a demo.

## 5. Current memory capabilities and target design

### Verified current state at the PR #65 branch

- The retired managed-agent configuration has `memory_config.enabled: false` and `include_other_conversation_context: false`.
- The code-owned Assistant UI holds messages in React component state for the active page session; it does not load or persist managed-agent conversation history through PR #65.
- `getAgentContext` retrieves user-owned structured context for a signed-in user. It is not a separate preference-memory feature and is not evidence for clinical claims.
- No `CarePreferenceMemory` entity or completed user-facing communication-preference memory-management feature is implemented.

### Approved target for the first preference-memory version

Build a separate, explicit opt-in memory for **non-sensitive communication and presentation preferences only**, for example:

- preferred interface/response language;
- answer length or explanation style;
- preferred routine presentation format;
- accessibility or display preferences, when voluntarily provided.

Do **not** copy or persist the following in this preference-memory store:

- medical history or diagnoses;
- medications or treatment details;
- allergies or pregnancy/breastfeeding status;
- symptoms, severity logs, or temporal-health observations;
- scan images, face images, or image-derived assessments;
- clinical matches, scores, or assessment results;
- raw chat transcripts or free-text health narratives.

Keep those data in their existing governed, user-scoped flows, with their own access and retention rules. Preference memory must never become scientific evidence or clinical authority.

### Required implementation controls

- Memory is off until the user gives clear, affirmative, informed consent.
- Record consent status, consent text/version, and timestamps needed to demonstrate the choice.
- Derive the authenticated user identity on the server from the request. Never trust a client-supplied user ID.
- Enforce per-user isolation at the backend and entity access-policy layers; fail closed for anonymous, missing, or mismatched identity.
- Expose only the minimum approved preference fields to the agent.
- Provide user controls to view, edit, disable, withdraw consent, and delete the preference memory.
- Withdrawal must stop further memory writes and reads; deletion must remove the active memory record and any derived preference copy within the feature's control.
- Do not use the platform's broad automatic agent-memory feature as a shortcut for sensitive or mixed-context data. Reassess it only after its scope and privacy behavior are explicitly verified.
- Preserve existing minimum-age restrictions. Do not expand eligibility to minors as part of this feature.
- Complete privacy, retention, data-transfer, and legal review before production rollout.

### Current implementation status

**Not implemented.** The items above are a design target, not a statement that the memory feature exists. No production schema, record, or user consent state has been changed by this documentation task.

## 6. Project memory for coding agents

This file and `DECISIONS.md` are the persistent project handoff. At the start of every coding task, read them after `AGENTS.md`, `README.md`, and `CLAUDE.md`.

At the end of a coding task:

1. Verify the actual branch, changed files, diff, and commit(s).
2. Record only facts supported by inspected code, GitHub/Base44 state, or completed checks.
3. Distinguish `verified`, `reported by PR/CI metadata`, `planned`, `blocked`, and `unknown`.
4. Record exact test commands and outcomes. Never state a check passed unless it was actually run or supported by a clearly identified CI result.
5. Update open PRs/issues and the next concrete action only after rechecking their current state.
6. Do not record patient data, personal health details, user identifiers, credentials, tokens, secrets, or private conversation content.
7. Keep entries concise. Move durable architecture decisions to `DECISIONS.md`.

Do not turn every user conversation into a memory entry. Update project memory when a material engineering fact, decision, verified status, blocker, or next action changes.

## 7. Verified repository and release snapshot

### Main branch baseline

- Snapshot commit: `aed301d3b87ddc3a9d247322389913a6a6db4139` — commit message: `Update base44 packages`.
- Repository metadata reported `main` as the default branch.
- This snapshot is historical. Always refresh GitHub and Base44 state before relying on it in a later session.

### Known pull requests and blockers at the snapshot

- **PR #2 — governance qualification hardening:** open, Draft, and unmerged at the last inspected state. Its stated scope includes reviewer credentials, independent verification, multidisciplinary decisions, audit commitment, and strict evidence eligibility. The review report supplied in the current work session states that the inspected portions did not establish a confirmed vulnerability, but the full `record-review-action` authentication path was not verified because the reviewer could not inspect the entire file. Treat that handler's security status as **unverified**, not safe or vulnerable.
- **Issue #3 — legacy evidence reconciliation:** tracks seven legacy approved claims whose claim-level `evidence_status` and source `identity_verification_status` were missing in the recorded live audit. Do not automatically backfill, revoke, or change claims. Qualified human source/claim review is required before activating the strict gate for those records.
- **PR #14 — final TypeScript cleanup:** open Draft and unmerged in the last inspected metadata. Its PR description reports 119 tests across 13 files, lint, build, and zero repository-wide TypeScript diagnostics on its stacked head. This is PR-reported CI evidence, not a test run on `main`; the branch chain is not already in `main` or proof of the deployed app's state.
- PRs #13 and #12 are preceding stacked type-cleanup changes. Verify the live PR chain before rebasing, merging, or changing branch relationships.
- **PR #15 — project memory documentation:** open Draft, from `docs/project-memory` to `main`, with three documentation files changed. The PR description records that no tests were run because this is a Markdown-only change. It remains unmerged and must be reviewed manually.
- Other governance/security/type cleanup branches may exist. Query GitHub rather than relying on this list.

### Release controls

- No merge, Base44 publish, deployment, production migration, or production-record change was performed as part of creating this memory.
- Do not merge or deploy based solely on green CI where separate evidence, reviewer, privacy, or runtime prerequisites remain.
- GitHub pushes can affect the connected Base44 Builder. Keep changes on a clearly named branch and open a reviewable pull request.

## 8. Next actions

1. Review Draft PR #15 and its complete three-file diff; decide whether to merge it manually. Do not merge automatically.
2. Continue the independent PR #2 security review by obtaining and inspecting the complete `record-review-action` implementation and its tests. Do not declare its authentication path safe until verified.
3. Keep Issue #3 as a human-governed evidence reconciliation prerequisite.
4. After PR #15 is reviewed and, if approved, merged by an authorized human, verify the docs are on `main`.
5. Design and implement the user preference-memory feature in a separate feature branch, beginning with a data-flow/privacy review and tests.

## 9. Change log

- 2026-11-25 — Initial project memory and architecture decision log created on `docs/project-memory`; `CLAUDE.md` updated to read and maintain them. Draft PR #15 opened to `main`. Content is a snapshot based on repository files, GitHub metadata, and the explicitly recorded project review report. No application code or production data was changed.


## 10. Current engineering handoff — 2026-12-03

This section supersedes the historical next-action snapshot above. It records the state after two verified application PR merges.

### Main and completed PRs

- Current GitHub `main`: `6b5f830dbe2540a831934b969201fada4fc47cb8`.
- PR #55 merged at `015b57a7c4ea9e9bf40cf60840d50296eebd70eb`: fixed duplicate bilingual contact translation keys, separated `web.contact.description` from the `web.contact.message` field label, and added the AST duplicate-key regression test. Governance and Application CI succeeded on the exact PR head.
- PR #56 merged at `6b5f830dbe2540a831934b969201fada4fc47cb8`: no-reviewed-evidence empty state now returns to Home in Arabic and English; no-input empty state still returns to `/conditions`; the governed clinical evidence gate was not relaxed. Governance tests, lint, build, and protected Deno checks succeeded on the exact PR head.
- PRs #52 and #54 were closed as superseded. Do not reopen or merge those older copies.
- The previous docs PR #53 is based on stale main and is replaced by PR #57, a documentation-only refresh based on current main.

### Current open-branch state relative to main

| PR | Ahead | Behind | Exact-head CI / blocker |
|---|---:|---:|---|
| #46 | 25 | 4 | Four `action_required` runs; exact job detail unavailable in audit. Do not merge until reviewed, rerun, and dependency audit is inspected. |
| #39 | 8 | 4 | Governance and Application CI succeeded on recorded head; refresh and review before merge. Must precede overlapping #41. |
| #37 | 27 | 5 | Both current workflows succeeded on recorded head; refresh onto current main before merging/stacking. |
| #38 | 105 | 5 | Two `action_required` runs; exact job detail unavailable. Stacked on #37 and not released to main/Base44. |
| #41 | 102 | 5 | Own CI passed, but branch is diverged from current #38 base; reconcile only after #39 and final #38. |
| #51 | 6 | 4 | CI succeeded; overlaps fail-closed product behavior already ported into #38. Reconcile one canonical copy. |
| #44 | 5 | 4 | Three `action_required` runs; reconcile once with #46. |
| #43 | 1 | 4 | Documentation-only; Governance CI succeeded, but refresh status claims. |
| #33 | 15 | 5 | Governance CI succeeded; PR description says it is not wired into current live runtime. Selectively consolidate with #38. |
| #31 | 3 | 15 | Stale architecture page; refresh before review. |
| #5 | 17 | 47 | Historical MFA checks passed; branch is stale. |
| #6 | 28 | 47 | Historical type-check passed; keep stacked on #5 and rebase the stack. |
| #16 | 54 | 45 | Recorded validation failed at static-check enforcement; privacy/consent/retention/data-transfer gates remain closed. |
| #57 | 0 | 0 | Current-main documentation refresh; exact-head Governance CI must pass before merge. |

The current open inventory after replacing/closing the older docs branch is 13 application PRs plus PR #57 (14 open total). Do not treat this as a single merge batch.

### External services and release boundary

- The last connector audit verified the Base44 source-repository connection to GitHub as active, Google Drive as active read-only, and Google Sheets as connected with a write-enabled contact-inquiry code path. A real Drive search and Sheets write were not exercised.
- Drive search and evidence preparation remain admin-only discovery/preparation; only the governed review workflow can release eligible evidence to patient retrieval.
- The last observed Base44 app revision was `e642b2a1d78cdcecb001f4ede870e7a226770e68`. Base44 synchronization, authenticated runtime behavior, and publish/deploy for the newer GitHub main head have not been verified. Do not claim the merged commits are live to patients until those checks are completed.
- No patient, clinical knowledge, reviewer, or contact records were changed by these PR merges. No Base44 publish/deploy was performed.

## 11. PR #65 unit-test failure follow-up — 2026-12-03

- CI run `47169208118` failed at commit `ba905a88953ec333bc7ecf1c21b128fe472e733c` because EVAL-005's policy-only response was still being tested as if it included retrieved source citations. The stale source-signal test also assumed EVAL-005 required references.
- Commit `cd3dcb3b308cd6fc1f9d80c1b765be7d753d7d76` updates citation tests to use a separate reference sample and verifies the source-signal matcher independently from EVAL-005.
- Local `npm test` passed (21 files, 254 tests), `npm run lint` passed, and `npm run build` passed. `npm run typecheck` reports existing JSX prop diagnostics in unrelated files; the CI frontend diagnostics step is non-blocking.
- CI run `47169888301` on `cd3dcb3` passed unit tests, ESLint, and frontend diagnostics; its build step was cancelled. Later CI run `47170056759` on descendant commit `b376f9572ba7c6e7d41db3a05a9a773daf7d5462` passed the complete job, including build. No Base44 publish/deploy was performed.

## 12. PR #65 governance CI evaluation regression — 2026-12-03

- Actions run `47169450343` / job `144478461458` failed in `npm test` at commit `4f11df7a020baf701848aa3a765939449c4234e3`. Five assertions in `src/lib/__tests__/agentEvaluation.test.js` failed: EVAL-005's policy-only answer was classified as `UNKNOWN`, bracketed record citations were not collected, and the `sources` signal assertion expected a matcher entry that was absent. The workflow skipped lint, build, and Deno checks after the test failure.
- The current checked-out descendant `b376f95` contains the evaluation-contract corrections: source-conflict policy wording is recognized as answer substance, supported record citation formats are collected, and the independent `sources` matcher is present. No application-code change was needed in this follow-up.
- Focused local validation: `npm test -- --run src/lib/__tests__/agentEvaluation.test.js` passed (44 tests). Governance CI run `47170056814` on `b376f9572ba7c6e7d41db3a05a9a773daf7d5462` passed tests, ESLint, build, protected Deno checks, and its informational repository TypeScript check. Application CI run `47170056759` on the same commit also passed.
- This follow-up changed only project handoff documentation. No Base44 publish/deploy or production data change was performed.


## 13. Verified readiness audit after PR #65 CI recovery — 2026-12-03

### GitHub and validation state

- GitHub `main` remains at `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`.
- PR #65 remains open, Draft, and unmerged on `feat/central-problem-solver-rebased-dec03`, head `98636a328d591f794d5868f7f27481bcc8c9a107`. It is reported mergeable. The PR has 27 changed files and no submitted reviews or inline review threads at this audit.
- Exact-head **Application CI Validation** run `47173235090` and **Governance hardening checks** run `47173235211` both completed successfully.
- The successful Governance workflow on the PR branch runs Deno checks over `problemSolverDecision.ts`, `clinicProblemSolverAgent.ts`, both central gateway functions, protected review functions, and governed retrieval functions. This is already included on the PR branch; do not duplicate the change.
- The medication-advice regression is now aligned: EVAL-003 expects `ESCALATE` and a qualified clinician/pharmacist referral. The separate insufficient-evidence case remains distinct.
- Both exact-head CI installs reported **18 npm audit advisories (7 moderate, 10 high, 1 critical)** during `npm ci`. This does not fail the current workflows and has not been remediated. Obtain the detailed `npm audit` report and assess compatible updates before changing dependency versions; do not run `npm audit fix --force` blindly.
- PRs #62, #63, and #64 remain open Draft documentation-only PRs. Each changes only `PROJECT_MEMORY.md` and records historical CI/failure follow-up. They are not additional application fixes. Reconcile their unique historical information before deciding whether to close them as superseded; do not merge the three copies as a batch.

### Base44 live state — read-only observation

- The DermAura app reports `ready` at revision `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`, matching GitHub `main`, not PR #65. The code-owned gateway is therefore not confirmed in the live app.
- App profile: Vite SPA, current backend runtime, custom auth enabled, backend functions entitlement available, and Workflows entitlement unavailable on the observed plan. Do not promise scheduled workflows/reminders as a currently available capability.
- Base44's GitHub source connection is active, can push, and has its webhook enabled. Google Drive and Google Sheets connectors are active. Connection state does not by itself prove a fresh Drive search or a successful Sheets transaction.
- The live `KnowledgeEntry` schema does not yet contain `source_id`; all 71 existing `KnowledgeEntry` records currently have no `source_id`. The live schema list does not contain `ProblemSolverTrace`. PR #65 adds the source-id field and the new trace entity on its branch. Confirm both after an authorized merge and Base44 synchronization; do not create production schema/data manually as a workaround.
- No new central-agent production runtime test was performed during this audit. Do not treat GitHub CI as proof that the PR branch is running in Base44.

### Live evidence-governance data snapshot — read only

- `KnowledgeClaim`: 32 records — 7 currently marked `approved`, 25 `draft`.
- The 7 approved claims all point to `SRC-CFSP-2006`. Five require the cosmetic-scientist discipline; two require both cosmetic-scientist and dermatologist review.
- `ReviewerCredential`: 0 records. `ReviewNote`: 101 records, with no observed committed formal decisions, audit-log commitments, or evidence-outcome commitments in the queried fields. `ReviewLog`: 72 historical log records (71 claim records and 1 source record); a log entry alone is not a current credentialed reviewer decision.
- Therefore the 7 approved labels do **not** currently satisfy the branch's stricter credentialed, current-round approval gate. Do not assume they are patient-retrievable merely because their status says `approved`; do not fabricate reviewer identities, qualifications, approvals, or credentials.
- `KnowledgeEntry`: 71 records, all `Pending scientific review`. None has `source_id` populated.
- `KnowledgeSource`: 6 records: 2 are `verified / internally_verified`; 1 is `verified` with identity status missing; 2 require access; 1 remains unverified with an external-corroboration/internal-identity gap. Only explicitly internally verified sources can satisfy the current source-identity gate.
- `EvidencePreparation`: 26 records — 19 direct-evidence findings, 6 partial findings, 1 not found in the current file; 15 are marked sufficient for a complete claim. Evidence-preparation results are not reviewer approvals and do not change claim status.
- `AgentEvaluationRun`: 29 existing records still name the legacy `zabella_clinic_advisor`; the latest observed record is from 2026-11-18. These historical evaluations are not a live acceptance test of the new code-owned gateway.
- The current evidence/governance state means a safe patient-facing factual `ANSWER` may be withheld until qualified reviewer credentials, current formal decisions, complete traceable records, and approved source identity are established. This is an intentional fail-closed result, not a reason to weaken the gate.

### Next safe sequence

1. Complete human review of PR #65's full diff. Keep it Draft until the reviewer approves the architecture, authorization path, evidence gate, and release scope.
2. After an authorized merge, verify the Base44 GitHub sync and the live `ProblemSolverTrace` / `KnowledgeEntry.source_id` schemas and deployed central functions. Checkpoint the Base44 state before any further Builder-side edit. Do not publish/deploy without a separate explicit release decision.
3. Use the existing protected reviewer-credential workflow with real qualified reviewers and independent verification. The reviewer must not verify their own credential. No agent or coding assistant may invent or attest qualifications.
4. Review the 71 pending knowledge entries and remaining source identity/access gaps through the established human workflow. Do not bulk-promote records or convert preparation notes into decisions.
5. Only after the live schema/functions and human governance prerequisites are confirmed, run authenticated synthetic end-to-end tests for ANSWER, CLARIFY, INSUFFICIENT_EVIDENCE, ESCALATE, audit-failure handling, and forbidden tool calls. Do not use real patient data in fixtures.
6. Obtain the detailed npm audit report and remediate dependencies in a separate reviewable change. Keep Workflows-dependent features out of the release plan until the entitlement changes or an approved non-Workflows design is chosen.

**Release boundary:** No PR was merged or closed, no Base44 publish/deploy was performed, no production schema or records were modified, and no reviewer credential or decision was created in this audit.


## 14. Reviewer credential workflow reachability and account prerequisite — 2026-12-03

- The credential-management UI is implemented and reachable from **Settings → Human Review Center** (`/review-center`). `ReviewCenter.jsx` imports and renders `ReviewerCredentialPanel`; the page returns an admin-only view for non-admin accounts, and the Settings link is shown only when `user.role === "admin"`.
- `ReviewerCredentialPanel` remains the admin registry in `Human Review Center`; `ReviewerWorkbench` now offers credential self-submission to the authenticated professional. The protected `record-review-action` function allows a non-admin to register only their own account, while an administrator may register another account only with an explicit consent attestation. `verify_credential` and `revoke_credential` remain admin-only. `ReviewerCredential` direct create/update/delete remain disabled by entity RLS.
- Every new registration records `registration_consent`, `registration_consent_at`, `registration_consent_method`, and `registration_consent_recorded_by_user_id`; status remains `pending`. A separate admin must check the issuing authority and record verification source and notes. A self-submitting professional is also the registrar, so the existing single separate admin can verify; when an admin registers on behalf of someone else, a third distinct administrator is needed to verify.
- The live Base44 `User` snapshot contained one account (`admin: 1`) and no separate reviewer account; the live `ReviewerCredential` registry was empty. The self-submission route exists only on PR #65 and is not yet in the live app. The remaining operational prerequisite is to invite the real qualified reviewer as a normal app user; do not create a second admin solely for this if the reviewer can self-submit.
- `my_credentials` returns only the signed-in user's own credential status. Active duplicates for the same reviewer, discipline, and credential reference are blocked; revoked records remain in history and may be superseded by a new pending submission. Reviewer Workbench derives allowed disciplines only from credentials bound to the authenticated user's account. A credential number or professional identity must not be invented, borrowed, or submitted through ChatGPT.
- The approved claim snapshot still requires cosmetic-scientist review for five records and both cosmetic-scientist and dermatologist review for two records. No credential, review decision, claim status, or evidence record was changed during this audit.

**Next operational prerequisite after authorized merge and Base44 sync:** invite the actual qualified reviewer as a normal app user. The professional signs into Reviewer Workbench, submits their own current credential, and records consent. The existing administrator then checks the relevant official issuer/registry and independently verifies the pending record in Human Review Center. Do not use a copied or borrowed account, and do not enable review assignments before verification.


## 15. Shared reviewer-credential invariant and latest validation — 2026-12-03

### Canonical enforcement

- Added `base44/shared/reviewerCredentialPolicy.ts` as the single canonical policy for consent provenance and independent verification:
  - `hasCredentialConsentProvenance` requires an explicit consent flag, timestamp, and actor equal to the registrar. `professional_self_submission` requires registrar = reviewer; `admin_attestation` requires registrar ≠ reviewer.
  - `hasIndependentCredentialVerifier` requires a verifier id distinct from both reviewer and registrar.
  - `isFullyVerifiedReviewerCredential` combines consent, reviewer binding, verified status, independent verifier, and verification timestamp.
- `base44/functions/record-review-action/policy.ts` uses this shared rule for reviewer queue access, credential matching, and the protected verification action.
- `base44/functions/getGovernedKnowledge/eligibility.ts` uses the same shared rule when deciding whether historic/current reviewer notes may support patient-facing retrieval. This removes the earlier mismatch where reviewer queue access and patient retrieval had slightly different credential requirements.
- Direct `ReviewerCredential` entity writes remain disabled. Credential registration and verification continue through the protected backend only.
- Added regression coverage for self-submission, administrator attestation, missing/incorrect consent provenance, and a verifier who is the reviewer or registrar. Updated the legacy duplicate test file's credential fixtures to contain the required consent provenance; the initial CI run correctly failed until those outdated fixtures were aligned. No production credential records were changed.

### Exact-head CI — code head `8a8e97a5ad1fc080054debfe393fe536a9063cc9`

- **Application CI Validation** run `47179012630`: passed. Locked dependency install, unit tests, ESLint, frontend TypeScript diagnostic baseline, and production build all succeeded. Deno-specific checks in this workflow are intentionally skipped.
- **Governance hardening checks** run `47179012656`: passed. Unit tests, ESLint, production build, protected review/patient-retrieval Deno type-check, and repository-wide informational TypeScript step all succeeded.
- The first run at the preceding code head exposed two stale credential fixtures in `src/lib/governedKnowledgeEligibility.test.js`; these fixtures were updated with explicit consent provenance, and both workflows then passed on the exact head above.
- PR #65 remains open, Draft, unmerged, and mergeable. The passed runs are evidence for this PR head only; they do not establish that the code is running in Base44.

### Follow-up on Application CI run `47178823492`

- Job `144512116136` failed at head `01520d5562d0ed46eebca62a896f75b412087aa1` because two assertions in `src/lib/governedKnowledgeEligibility.test.js` supplied credential fixtures without the consent provenance and independent verification evidence required by the shared policy. The fixture corrections are already present in the current branch; no application-code change was needed in this follow-up.
- Local validation on checkout `fcc74cc`: `npm ci` succeeded; `npm test` passed (21 files, 277 tests); `npm run lint` passed; `npm run build` passed. `npm run typecheck` reported 327 repository-wide diagnostics and is non-blocking in the Application CI workflow. `npm ci` reported 18 dependency advisories; no dependency changes were made.
- No Base44 publish/deploy or production data changes were performed.

### Release boundary and next sequence

- Base44 live was last observed at `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`; no merge, Base44 sync, publish/deploy, production schema change, or patient/knowledge/reviewer record mutation occurred in this validation.
- After an authorized merge and verified Base44 sync, confirm that `ProblemSolverTrace`, `KnowledgeEntry.source_id`, the shared credential policy, and both dependent backend functions are present in the live app. Use a Base44 checkpoint before any Builder-side change; do not publish until a separate release decision.
- Invite the real qualified professional as a normal app user. They submit their own current credential via Reviewer Workbench; an administrator verifies it against the actual issuing registry in Human Review Center. Do not fabricate, borrow, or auto-verify credentials.
- Continue source identity/access review and human review of pending knowledge records. Do not bulk-promote entries or claims. Run authenticated synthetic end-to-end tests only after code sync; do not use real patient data in fixtures.
- Dependency remediation in PR #46 remains a separate review item: it includes a React Router major upgrade and an older base. Its prior zero-advisory result must not be assumed to validate current main or PR #65.

**No patient records, clinical knowledge statuses, reviewer credentials, or formal review decisions were changed by this validation.**


## 16. Verification-source evidence required for credential eligibility — 2026-12-03

- Tightened `base44/shared/reviewerCredentialPolicy.ts`: a reviewer credential is now eligible only when it has both a non-empty verification-source reference of at least 8 characters and verification notes of at least 15 characters, in addition to consent provenance, `verified` status, verification timestamp, user binding, and a verifier different from both reviewer and registrar.
- The protected `verify_credential` action already enforces these minimum lengths and writes `verification_source` and `verification_notes`; the shared eligibility helper now checks that the evidence remains present when used by reviewer queue access and patient-facing governed retrieval.
- Added negative tests for missing verification source and insufficient verification notes, and updated legacy test fixtures to include realistic, clearly synthetic verification evidence. No real professional identity, licence number, or live credential was created.
- Governance hardening run `47178571379` (job `144511143566`, code head `e818dd8a707624787ca0198b0f78089443547443`) failed in `npm test` before lint, build, or backend type-check ran. Six assertions failed across `src/lib/__tests__/reviewGovernancePolicy.test.js` and `src/lib/governedKnowledgeEligibility.test.js`; the failed-head fixtures lacked consent provenance and/or verification evidence required by the shared fail-closed policy. The current fixtures include that metadata, so no additional application-code change was needed.
- Follow-up local validation: targeted governance tests passed (2 files, 72 tests); `npm test` passed (21 files, 277 tests); `npm run lint` and `npm run build` passed. The build emitted existing environment/configuration and stylesheet-order warnings. Deno was unavailable locally, so `deno check` was not run; `npm run typecheck` returned nonzero with repository-wide diagnostics and remains informational in CI. `npm ci` reported 18 dependency advisories; no dependency changes were made.
- Governance hardening run `47178579510` / job `144511173170` failed in `npm test`: two positive assertions in `src/lib/governedKnowledgeEligibility.test.js` used credential fixtures missing the consent provenance and independent verification evidence required by the shared fail-closed policy. The production gate was correct; the required fixture fields are already present in the current branch.
- Application CI run `47178585287` / job `144511199027` failed at code head `0a773963ffb088f784ba6633c0a29e6be12be221` in `npm test`: two positive assertions in `src/lib/governedKnowledgeEligibility.test.js` received `false` because legacy credential fixtures lacked the consent provenance and independent verification fields required by the shared policy. The production gate was correctly failing closed; the fixture correction is already present in the current branch.
- On the current checkout, `npm test` passed (21 files, 277 tests), `npm run lint` passed, and `npm run build` passed with existing Base44 configuration, CSS import-order, Browserslist, and chunk-size warnings. `npm run typecheck` still reports 327 repository-wide diagnostics and is informational in Application CI. Application CI run `47179948198` subsequently passed on code head `1d125e751c6ba92db114ac957409ecd5f4be6545`.
- Governance hardening run `47179948032` passed all steps on code head `1d125e751c6ba92db114ac957409ecd5f4be6545`, including tests, ESLint, build, and the protected-function Deno check.
- No application-code change was needed in this follow-up; no Base44 publish/deploy or production data change was performed.
- Exact code head `fcc74ccaa9e1e0d117227b9186b38457a4f048fb` passed both **Application CI Validation** run `47179704776` and **Governance hardening checks** run `47179704834`. Both unit-test suites, ESLint, and production build passed; Governance Deno type-check and repository-wide informational TypeScript also passed.
- PR #65 remains open/Draft/unmerged. Base44 live remains on `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`; no Base44 sync, publish/deploy, production schema update, or clinical/reviewer record mutation was performed.

**Operational release prerequisite remains unchanged:** after an authorized merge and Base44 sync, a real reviewer must submit their own current credential, and an administrator must check the issuing registry and record the verification source and what was matched. The clinic must not issue reviewer assignments or patient-facing factual answers on the basis of incomplete or unverified credential records.

## 17. Follow-up on Governance CI run `47178562553` — 2026-12-03

- Job `144511121949` failed at code head `1f1e8823b1d46479553a93ad597e3468c15b4c23` during `npm test`: four positive assertions in `src/lib/__tests__/reviewGovernancePolicy.test.js` used a credential fixture without the consent provenance required by `hasCredentialConsentProvenance`. The policy correctly failed closed.
- The current checkout (`5338b6019d806870450883a7ef7b6632141b493b`, PR #65) already has the fixture's consent provenance and verification evidence. No additional application-code change was needed in this follow-up.
- Local verification: the focused policy test passed (52 tests), `npm test` passed (21 files, 277 tests), `npm run lint` passed, and `npm run build` passed with existing Base44 configuration, CSS import-order, Browserslist, and chunk-size warnings. `npm run typecheck` reported 327 repository-wide diagnostics and is informational in the Governance workflow. The protected-backend Deno check was not run locally because Deno is not installed.
- `npm ci` succeeded and reported 18 dependency advisories; no dependency changes were made. No Base44 publish/deploy or production data change was performed.

## 18. Follow-up on Governance CI run `47178585257` — 2026-12-03

- Job `144511193375` failed at code head `0a773963ffb088f784ba6633c0a29e6be12be221` in unit tests: two assertions in `src/lib/governedKnowledgeEligibility.test.js` supplied legacy credential fixtures without consent provenance. The shared policy correctly rejected them; weakening the policy would violate the reviewer-credential invariant.
- The fixture correction is already present in the current branch. Exact-head Governance run `47179948032` at `1d125e751c6ba92db114ac957409ecd5f4be6545` passed unit tests, ESLint, production build, protected backend Deno type-check, and the informational repository-wide TypeScript step.
- Follow-up local validation: `npm ci` succeeded (reported 18 dependency advisories); `npm test` passed (21 files, 277 tests); `npm run lint` and `npm run build` passed. `npm run typecheck` returned nonzero with repository-wide diagnostics and remains informational in CI. Deno was unavailable locally; the exact-head Actions run above completed its Deno check successfully.
- No application-code change was needed in this follow-up because the fix was already in the branch. No Base44 publish/deploy or production data changes were performed.


## 19. Final review: prior reviewer decisions require the shared credential policy — 2026-12-03

- Final code review found and fixed one remaining split in credential enforcement: `reviewerCredentialActiveForNote` in `base44/functions/record-review-action/policy.ts` still used the legacy verification-only predicate for historical review notes.
- Replaced that check with `isFullyVerifiedReviewerCredential` from `base44/shared/reviewerCredentialPolicy.ts`. The current credential must now have valid consent provenance, `verified` status, independent verifier, verification timestamp, verification-source reference, and substantive verification notes before any prior decision tied to it can count.
- Added seven negative regression cases for missing consent, missing consent timestamp, consent-actor mismatch, wrong self-submission mode, missing verification source, missing verification notes, and verifier equal to registrar. These ensure historical notes do not satisfy required disciplines when the credential is incomplete.
- The code change was committed as `1d3792e74deb26136673b2c7a7a3a15b61b44a80`; the regression tests as `2b662c9736224c02f950c6b196e48f2e1966c756`.
- Exact code-head CI passed: Application CI run `47181053611` and Governance run `47181053645`. Both unit test suites, lint, production build, and protected backend Deno checks passed.
- The PR then received a documentation-only update (`PROJECT_MEMORY.md`, 9 added lines) at head `d02cc54de8bd882e7271d0d54fe5c0fc355634b2`. The two Actions runs on that documentation head (`47181346678`, `47181346693`) ended with `action_required` before creating any jobs. This is not a test failure; the exact code head immediately before it already passed. A manual GitHub workflow approval may be required to run checks on the latest documentation head.
- PR #65 remains open, Draft, unmerged, and mergeable; it is 98 commits ahead of main and 0 behind. No human reviews or inline review threads are recorded.
- Base44 live remains at `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`. No merge, sync, publish/deploy, production schema mutation, patient data change, knowledge status change, reviewer credential, or formal review decision was performed.

**Next gate:** review/approve the workflow run in GitHub if it presents the manual approval control; then complete a human review of PR #65. Only after an authorized merge should the Base44 schema/function sync and authenticated synthetic end-to-end testing proceed.


## 20. KnowledgeEntry patient-release gate — 2026-12-03

- Final review found that the legacy `KnowledgeEntry` schema has a simple `review_status` field and source metadata, but no current credentialed reviewer-decision ledger and no link to a `KnowledgeClaim` review round. Therefore an `approved` string alone cannot establish a qualified human approval.
- Added `hasCurrentVerifiedEntryApproval` in `base44/functions/getGovernedKnowledge/eligibility.ts`, intentionally fail-closed until a formal entry review workflow exists. The patient retrieval endpoint excludes all KnowledgeEntry records and reports how many are held outside patient release.
- Added defense in depth: `base44/shared/problemSolverDecision.ts` refuses KnowledgeEntry records even if a malformed retrieval response contains one, and `src/lib/clinicProblemSolverResult.js` independently rejects them at the client release boundary. Removed the KnowledgeEntry patient formatter path.
- Regression tests now prove that an entry with `review_status: approved`, an internally verified source, a page locator, and educational text is still rejected without credentialed reviewer approval. Positive ANSWER fixtures now use formally reviewed KnowledgeClaim records.
- Exact code head `4417b14617743e22ec60b1515a2112bad4930e04` passed **Application CI Validation** run `47184469348` and **Governance hardening checks** run `47184469363`. Both unit test suites, ESLint, and production build passed; Governance Deno checks for protected review/retrieval functions passed; frontend/repository-wide TypeScript diagnostic steps completed as configured.
- This is a release restriction, not a change to existing records: no KnowledgeEntry or KnowledgeClaim status was modified. Entries may remain available for restricted administration/source preparation, but patient-facing factual release must use current approved KnowledgeClaim records until an equivalent credentialed entry workflow is implemented.
- PR #65 remains open, Draft, unmerged, and mergeable. Base44 live remains on `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`; no sync, publish/deploy, production schema mutation, patient data change, credential registration, or formal review decision was performed.

**Next release gate:** complete a human review of the full PR diff, then obtain authorized merge approval; verify Base44 sync separately; test only with authenticated synthetic records. Do not bulk-promote the 71 legacy KnowledgeEntry records.


## 21. Direct retrieval must exclude conditional claims — 2026-12-03

- Final security review found that `getGovernedKnowledge` authenticates the caller but is itself callable by any signed-in user. Its `isEligibleStatus` helper still allowed both `approved` and `conditional` KnowledgeClaim records to leave the backend endpoint.
- The central Problem Solver already filtered conditional records before formatting patient answers, but that downstream check did not protect a caller who invoked `getGovernedKnowledge` directly. The API therefore exposed conditional evidence to authenticated direct callers despite the policy that conditional content is unavailable until applicability conditions can be evaluated.
- Changed the backend eligibility set and helper to allow only exact `approved` status. The response's governance metadata now reports `allowed_statuses: ["approved"]` and explicitly discloses that conditional records are excluded until a record-specific applicability evaluator is active.
- Added regression tests at both the eligibility-policy and backend retrieval layers. A conditional claim with an otherwise verified source, quote, locator and evidence state is now rejected before the endpoint returns evidence.
- Kept the internal formal-decision parser capable of representing a conditional reviewer outcome; this does not imply patient release. The direct retrieval gate is the separate and stricter control.
- No claim status, source, reviewer credential, patient record, or Base44 production data was changed.

**Security invariant:** every authenticated endpoint that returns patient-facing evidence must enforce the same status eligibility itself; never rely only on a downstream UI or orchestration filter.


## 22. Direct patient-release review and latest CI — 2026-12-03

- Exact latest reviewed PR #65 code head: `c59ae2029fdafacda0bf570374e5acb269196121`.
- **Application CI Validation** run `47185902853` and **Governance hardening checks** run `47185902878` both completed successfully on this exact head. Unit tests, ESLint, production builds, the protected-function Deno check, and the configured informational TypeScript diagnostics completed successfully.
- Direct retrieval review found that `getGovernedKnowledge` is independently callable by any authenticated user, so patient-release eligibility cannot depend only on the central agent's downstream filter. The backend now allows only exact `approved` status and excludes conditional claims before returning them. Regression tests cover a conditional claim with otherwise complete source, locator, quote, and evidence metadata.
- Legacy `KnowledgeEntry` records remain excluded from patient release by the backend eligibility gate, the central runtime filter, and the client response validator. Their `review_status` string is not a credentialed reviewer decision.
- Reviewer credential registration, ownership, independent verifier, and current-round decision checks are enforced through the authenticated `record-review-action` backend and shared `reviewerCredentialPolicy`. `ReviewerCredential`, `ReviewNote`, and `ReviewLog` direct client writes remain disabled by their entity policies.
- PR #65 is still open, Draft, unmerged, and mergeable. No reviews or inline review threads have been submitted. Base44 Live remains at `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`, not the PR branch.
- No merge, Base44 sync/publish/deploy, production schema mutation, patient data change, knowledge status change, reviewer credential creation, or formal decision was performed.

**Remaining gate:** human review of the complete 36-file PR diff; then authorized merge approval; then a separate, verified Base44 synchronization and authenticated synthetic end-to-end runtime test. Do not treat green CI as production readiness.


## 23. Architecture handoff correction — 2026-12-03

- Reconciled the opening architecture map with the PR #65 implementation: the previous managed-agent tools `getGovernedKnowledge`, `getAgentContext`, and `screenTonightProduct` are not configured tools on the branch. The legacy managed-agent configuration is retired.
- The supported patient route is `Assistant.jsx` → `runLiveAgent` → authenticated `runClinicProblemSolverAgent` → one tool call to `runClinicProblemSolver` → authenticated `getGovernedKnowledge` when factual evidence is needed.
- The AI Gateway is orchestration only. It does not generate patient-facing scientific content; the deterministic UI formatter releases validated approved evidence or a fixed audited governance response.
- The Assistant message list is component state for the active page session, not persisted managed-agent conversation history. Structured profile context remains separate and is fetched only for questions requiring personal/temporal context.


## 24. Evaluation history must be scoped to the current agent — 2026-12-03

- Read-only inspection of Base44 Live found 29 historical `AgentEvaluationRun` records; all 29 are `run_mode: live` but identify the retired `zabella_clinic_advisor`. Their PASS values are historical and do not demonstrate that `zabella_code_problem_solver` passed the same cases.
- `CompetitionCommandCenter` previously counted `AgentEvaluationRun` entries by `run_mode` and evaluation ID only. It could therefore show a legacy managed-agent PASS as if it belonged to the new code-owned runtime. `AgentEvaluationLab` also displayed its latest run history without an agent identity filter.
- Added shared `src/lib/agentRuntimeIdentity.js`. Competition scorecards now count only live records whose `agent_name` exactly matches `zabella_code_problem_solver`; the Evaluation Lab history uses the same filter. New writes in the Lab, Control Room, and Competition Center use the shared constant.
- Corrected the Evaluation Lab's static EVAL-003 medication-advice demo response to match the formal `ESCALATE` contract, including a qualified clinician/pharmacist referral.
- Added regression tests for current-agent identity and live-mode filtering. This does not modify or delete the 29 historical records; it simply prevents them from being presented as current-agent evidence.
- No production data was changed. Current-agent evaluation results must be produced by actually running the new code-owned route after the reviewed branch is synchronized to an appropriate Base44 test environment.


## 25. Base44 release synchronization plan — 2026-12-03

- Added `docs/release/PR-65-BASE44-SYNC-CHECKLIST.md` as the source-controlled post-merge synchronization and acceptance runbook.
- Read-only comparison of PR #65 entity JSONC against the active Base44 Live schema registry identified three concrete differences: `ProblemSolverTrace` is absent; `ReviewerCredential` lacks the four explicit consent-provenance fields required by the branch; and `KnowledgeEntry` lacks the optional `source_id` field.
- The runbook records the exact schema additions, backend functions and agent configuration to synchronize, RLS that must be preserved, and safe negative/positive acceptance tests.
- The Base44 app currently has only its `main` branch. No branch-specific PR preview is available; no Live entity schema, function, agent config, patient record, reviewer credential, knowledge status or production data was changed.
- Base44 Live remains at `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`; PR #65 remains unmerged. Run the checklist only after independent human review, authorized merge, and confirmation of the exact merged commit.


## 26. ProblemSolverTrace is service-role-write only — 2026-12-03

- Tightened `base44/entities/ProblemSolverTrace.jsonc`: direct client `create`, `update`, and `delete` are now all explicitly denied; read remains admin-only.
- The authenticated central backend writes traces using `asServiceRole`, so normal patient requests retain their audit path without granting an admin browser session direct trace-creation rights.
- Updated the PR #65 Base44 synchronization checklist to match this stricter RLS contract.
- No Live schema or data was changed; apply this entity policy only after authorized merge and Base44 synchronization.


## 27. KnowledgeClaim status documentation aligned with patient release — 2026-12-03

- Corrected the `KnowledgeClaim.status` description: `conditional` remains a valid internal review outcome, but it is not patient-release authorization.
- Direct patient retrieval permits only exact `approved` status and additionally requires current credentialed multidisciplinary decisions, verified source identity, direct claim-level evidence and a verified printed locator. Conditional claims remain excluded until a trusted record-specific applicability evaluator is implemented and tested.
- Updated the Base44 release checklist to identify this as a schema-description clarification, not a structural field migration.
- No production schema, knowledge record or review decision was changed.


## 28. Google Drive source identity resolution — 2026-12-08

- Created isolated Base44 branch `fix/drive-source-resolution-20261208` (branch ID `6b1858ef6910a6bcefc21dda`) from the connected DermAura app. Main was not edited, merged, published or deployed.
- Read-only inspection confirmed the Google Drive connector is active with Drive read-only scope. The patient-facing assistant currently uses `getGovernedKnowledge`; Drive search remains admin-only discovery and must not be called directly from patient chat or used to expose raw Drive excerpts.
- Recent patient-run traces returned `INSUFFICIENT_EVIDENCE / NO_ELIGIBLE_APPROVED_EVIDENCE`. The live data snapshot at inspection contained 32 KnowledgeClaim records, 6 KnowledgeSource records, 26 EvidencePreparation records, 101 ReviewNote records, and 0 ReviewerCredential records. No review notes contained a committed credentialed decision or committed evidence outcome. Do not invent reviewer credentials or approvals.
- Identified legacy KnowledgeClaim source references containing the exact book title rather than the stable KnowledgeSource.source_id. Added `base44/shared/knowledgeSourceIdentity.ts` to resolve either a stable ID or one exact, unique title to the canonical source record. Unknown SRC IDs, duplicate titles, fuzzy aliases, and sources without internal identity verification remain blocked.
- Applied canonical source identity resolution to patient retrieval, human-review evidence-preparation matching, approval blockers, review-note source snapshots, and review UI source display/checklists. The protected review workflow stores the canonical internal source ID in new review notes; it does not change existing claim wording or approval status.
- Added regression coverage in `src/lib/__tests__/knowledgeSourceIdentity.test.js`, `src/lib/__tests__/governedKnowledgeEligibility.test.js`, and `src/lib/__tests__/reviewGovernancePolicy.test.js`.
- Validation on this branch: `npm test -- --run` passed 310 tests across 24 files; `npm run lint` passed; `npm run build` passed; `git diff --check` passed. `npm run typecheck` reports 309 existing repository-wide frontend diagnostics, with no diagnostics in the files changed for this task. Targeted `deno check` passed for `knowledgeSourceIdentity.ts`, `getGovernedKnowledge/eligibility.ts`, and `record-review-action/policy.ts`. Full entry-function Deno check was blocked because Deno's minimum dependency-age policy refused the Base44 SDK version requested by the project.
- Saved Base44 checkpoint `6b185c6971485c6748f78342`, commit `254a47278fb84de56bcd52cd62f0ab4218109a30`. Branch preview was shown for review.
- No patient-facing Drive content was exposed, no knowledge/review/credential records were changed, no approvals were added, and no production deployment occurred.
- Remaining release gates: add/independently verify genuine qualified reviewer credentials with consent, complete the actual multidisciplinary evidence review and source/printed-locator checks, run authenticated synthetic live-agent tests on the reviewed branch, and only then consider a separately authorized merge/deploy. The patient agent must continue withholding unsupported answers until those gates pass.

## 29. Reviewer credential registry surfaced in admin readiness — 2026-12-08

- Rechecked the live data before UI changes: ReviewerCredential count was 0 and committed ReviewNote decisions were 0. Do not manufacture a reviewer identity, qualification, consent, verification or decision.
- Reused the existing src/components/review/ReviewerCredentialPanel.jsx instead of creating a parallel credential workflow. It is now mounted on the admin-only src/pages/ReviewerReadiness.jsx page, with a new direct link from the admin section of src/pages/Settings.jsx.
- The panel uses the protected record-review-action actions. Professional self-submission or an administrator's explicit consent attestation records a pending credential; only a different administrator, distinct from both reviewer and registrar, can verify it after recording the actual issuer/registry reference and what was checked. This registration is not a review decision and cannot approve a claim.
- Added the missing explicit home route to BrandLogo on ReviewerReadiness and Settings pages; removed an unnecessary reviewer-account selection callback dependency in the credential panel.
- Validation after the complete branch changes: npm test -- --run passed 310 tests across 24 files; npm run lint passed; npm run build passed; git diff --check passed. npm run typecheck still reports 306 repository-wide diagnostics. No diagnostics point to the new credential panel, source-identity resolver, or changed review eligibility files; one remaining diagnostic points to the existing Settings page Button wrapper typing at line 314.
- Google Drive remains connected using the googledrive connector with read-only Drive scope; Google Sheets is also connected. These connectors do not grant the patient-facing assistant permission to answer from unreviewed Drive text.
- No credential, reviewer, ReviewNote, KnowledgeClaim status, KnowledgeSource verification state, patient data or production data was created or changed. No agent live test, merge or production deployment was performed.
- Continue only after a real professional submits a credential with explicit consent and an independent administrator verifies it against the issuing registry. Then qualified reviewers must perform the claim-specific multidisciplinary review before authenticated synthetic live-agent testing and any separately authorized release.

## 30. Clinic frontend reliability and accessibility PR — 2026-12-08

- Feature branch: `feat/clinic-professional-upgrade`, based on `origin/main` at `94dd65fa182684ac48da59cf6d9e96f45f8253ca` when the work began. Application changes are committed as `7c7041914cf110479898d880a5dc85c0742ef4a9`.
- Pull request [#70](https://github.com/Zubayda1990/dermaura/pull/70) is open, targets `main`, and is not a draft. It is not merged. Only the feature branch was pushed; no Base44 publish or deployment action was run. Per `AGENTS.md` and the README, a GitHub push may be reflected in the connected Base44 Builder.
- The PR changes 17 frontend files. It improves loading/error/retry and unknown states, clears stale location data on manual changes, handles geolocation failure, cleans up camera and temporary image-preview resources, adds upload progress, improves interaction announcements, and clarifies illustrative and non-diagnostic wording.
- No backend functions, agent decision/evidence governance, API or database schemas, production records, dependencies, or core integrations were changed.
- Exact local validation: `npm test` passed (23 files, 300 tests); `npm run lint` passed; `npm run build` passed with the existing Vite chunk-size warning; `git diff --check` passed. `npm run typecheck` reported 309 diagnostics, the same total as baseline, with matching counts by source file and diagnostic code.
- The earlier `npm ci` audit reported 18 dependency advisories (6 moderate, 11 high, 1 critical); dependencies were not changed. Local preview visually covered the landing page at desktop width only. Mobile was not separately visually checked, and backend-dependent flows were not verified because `VITE_BASE44_APP_BASE_URL` was unavailable in the local preview.
- The temporary Vite preview server was stopped. After human review and any authorized merge, manually smoke-test the changed flows on mobile and desktop in Arabic and English against the intended backend. If a Base44 deployment is wanted, use its normal release process separately; none was initiated here.

## 31. PR #69 and #70 merged; Base44-only readiness branch remains separate — 2026-12-08

- PR #69, `security/dependency-remediation-dec07`, was merged to GitHub `main` by squash at 2026-12-08 19:57:49 UTC. Merge commit: `dbaddd1d53678a5a6b721b8f3466d93885faafee`; exact verified PR head: `cd149a4dca83c85234fe3cc6c90e46feb35293f9`.
- PR #69 exact-head checks passed: Application CI Validation run `47910499761` and Governance hardening checks run `47910499739`. Reported checks include 322 tests across 25 files, ESLint, production build, protected Deno checks, and `npm audit --audit-level=moderate` with zero vulnerabilities.
- PR #70, `feat/clinic-professional-upgrade`, was merged to GitHub `main` by squash at 2026-12-08 19:58:49 UTC. Merge commit: `dcdaf74754f6702cc3d3f320b3bebc008e12b731`; exact verified PR head: `105f18fc73eb1130a9b4ef8372ee05d867f7a793`.
- PR #70 Governance hardening checks run `48123953010` passed on its exact PR head. Local validation reported 300 tests across 23 files, ESLint, build and `git diff --check` passed. Repository-wide `npm run typecheck` still reported 309 baseline diagnostics; do not describe the whole repository as type-clean. Mobile and backend-dependent smoke testing were not completed.
- Both PR merges affected GitHub source only. No Base44 deployment/publish, live-agent certification, database migration, patient data change, or reviewer credential creation was performed.
- Base44 app `DermAura` (`6a4d6b6799f917a5e0e8e6ac`) is listed in the connected account, but branch and code operations returned “Unable to access this app.” Do not infer that GitHub merges synchronized or deployed Base44 Live.
- Separate Base44 branch `fix/drive-source-resolution-20261208` (branch ID `6b1858ef6910a6bcefc21dda`) was not found among GitHub branches. Its latest checkpoint was `6b185fde40d2bd8c0c344512`, commit `3b8221725c2398d62606fe2dfdde266db7d42dad`. It contains the canonical source-identity resolver and the admin Reviewer Credential Registry surface. It remains unmerged and unpublished because Base44 access is currently denied and there is no corresponding GitHub branch/PR.
- The Base44-only branch passed 310 tests across 24 files, lint, build and `git diff --check`; repository-wide TypeScript checking still reports 306 diagnostics, including one existing `Settings.jsx` Button typing diagnostic. Live ReviewerCredential records and committed review decisions remained zero at the last read.
- Remaining release gates: regain authorized Base44 app access; inspect and validate branch state against the post-merge GitHub main; integrate the reviewer/source-identity changes without overwriting live state; then run authenticated synthetic live-agent tests and mobile/desktop smoke checks before any separately authorized deployment.

## 32. Base44 branch synchronized and reviewer readiness hardened — 2026-12-08

- Corrected the Base44 app identifier from an earlier mistyped value to the exact app returned by the authenticated app list: `6a4d6b6799f917a5e0c8e6ac`. Branch operations are now accessible.
- Synchronized `fix/drive-source-resolution-20261208` with Base44 `main` after GitHub PR #69 and #70 were merged. The sync completed without a user-input pause; Base44 reported the branch ready. It includes the canonical source identity resolver and admin Reviewer Credential Registry integration on top of the updated frontend and agent-governance source.
- Found a readiness-display defect: the admin Reviewer Readiness calculation treated typed credential references and old human logs as sufficient. It now reads the ReviewerCredential registry and matches each discipline's note by authenticated reviewer user ID, exact discipline, exact credential reference, and (when present) exact credential record ID. The shared `isFullyVerifiedReviewerCredential` policy enforces explicit consent provenance, a distinct independent verifier, current verified status, and verification details.
- Reviewer Readiness now requires note scope, reviewer identity, human audit event, and a matching independently verified credential for every discipline required by the claim. This is a pre-decision readiness indicator only; it does not commit, approve or change a claim.
- Added `src/lib/__tests__/reviewerReadiness.test.js` with 9 cases covering legacy references, verified credential acceptance, pending/revoked/consent-invalid records, self-verification, mismatched identity/discipline/reference, stale credential IDs, missing audit events, multidisciplinary coverage, and wrong note scope.
- Validation on the synchronized Base44 branch after this fix: `npm test -- --run` passed **341 tests across 27 files**; `npm run lint` passed; `npm run typecheck` passed with zero diagnostics; `npm run build` passed; `git diff --check` passed; `npm run audit` reported **0 vulnerabilities**; protected Deno checks passed for the Problem Solver, review-action, governed-knowledge, and Drive-search modules/functions.
- Harmless build warning: Browserslist caniuse-lite data is 10 months old; it did not fail the build.
- No ReviewerCredential, ReviewNote, KnowledgeClaim, KnowledgeSource, patient or production records were created or modified. No actual reviewer consent or credential verification was fabricated. No Base44 deployment/publish or live-agent certification has been performed yet.
- This section supersedes the earlier stale access/branch status recorded in section 31. Latest local validation and branch metadata should be used for future work. Before any publish, verify the final merged Base44 main preview, run authenticated synthetic agent tests, and manually smoke-test mobile/desktop flows in Arabic and English.

## 33. Base44 main merged and final synchronized verification — 2026-12-08

- Corrected the Base44 App ID from the earlier mistyped value; the authenticated account confirms DermAura is `6a4d6b6799f917a5e0c8e6ac`.
- Merged Base44 branch `fix/drive-source-resolution-20261208` (branch ID `6b1858ef6910a6bcefc21dda`) into Base44 `main` on 2026-12-08. The Base44 merge operation returned branch status `merged`, commit `ff6fe1de1532ddfa3fff841ec910fa73b9c2e94a`, and merge message `0c7b923b-6b6c-4cb0-b6a7-8c72bae4cec8`. It brought the canonical source-identity resolver, admin Reviewer Credential Registry UI, and verified-credential readiness gating into Base44 main. No production publish/deploy was performed.
- Post-merge Base44 main status is `ready`. Exact main validation: **341 tests passed / 27 files**; ESLint passed; TypeScript passed with zero diagnostics; Vite production build passed; `git diff --check` passed; `npm audit --audit-level=moderate` found **0 vulnerabilities**. Protected Deno checks passed for Problem Solver, review action, governed knowledge and Drive search.
- The admin Reviewer Readiness now uses the actual ReviewerCredential entity and requires a verified credential matching reviewer account, discipline and reference, plus human audit event and scoped note for each required discipline. Nine new regression tests cover valid, invalid and multidisciplinary credential cases. Readiness is not an approval and cannot change claim state.
- A post-merge read-only data check found **0 ReviewerCredential records** and **0 ReviewNote records with decision_committed=true**. No fabricated reviewers, consent, credentials, approvals, claims, patient records, or production records were added or altered.
- The main preview was shown. No publish/deploy, authenticated synthetic live-agent certification, or mobile/desktop manual smoke test was performed. Do not claim clinical or production readiness before those gates.
- Reviewed the remaining Base44 imported branch `fix/assistant-feature-cards-dec04` (ID `6b13073e332bd0baf3baaa72`). Its diff is only four paths: `src/pages/Assistant.jsx`, `src/lib/__tests__/patientDriveBoundary.test.js`, `package.json`, and `package-lock.json`. Its sync-from-main endpoint returned HTTP 500 twice, leaving the branch unchanged and active at commit `e581a6bed4dca7b2728899627e7ec6b4ad186fe5`.
- Inspection of Base44 main confirms all of that branch's substantive changes are already present in main: interactive bilingual evidence explainer cards and accessibility assertions in the patient Drive boundary test, and `@base44/sdk ^0.8.65`. The imported branch is therefore redundant; it was intentionally left active and unmerged rather than forcing an unnecessary stale merge.
- Current release gates: authentic professional consent and independent verification of real reviewer credentials; claim-specific multidisciplinary review with evidence and printed-locator checks; authenticated synthetic live-agent tests; mobile and desktop smoke checks in Arabic and English; only then consider an explicitly authorized Base44 deploy.

## 34. Firebase identity-policy Deno type-check failure — 2026-12-10

- Actions run `48622058940`, job `149422705907`, failed at the Deno check with TS7053 in `base44/shared/firebaseIdentityPolicy.ts:48`: the string-keyed header lookup did not narrow a union that also permits a `Headers`-style object. Unit tests, lint, frontend diagnostics, and governance preflights passed in that run.
- The task checkout did not contain the new Firebase identity policy or Firebase migration workflow from failing commit `14047bc2beb7181b22f3a2d29c691a6e4df0eeb6`. Added the policy with an explicit record cast for the plain-header lookup and added `src/lib/__tests__/firebaseIdentityPolicy.test.js`, including a Headers-style regression case. The cast does not change runtime behavior.
- Changes committed and pushed on `copilot/fix-github-actions-job-another-one` as `698d86b` (`Fix Firebase identity policy type check`). Files changed: `base44/shared/firebaseIdentityPolicy.ts` and `src/lib/__tests__/firebaseIdentityPolicy.test.js`.
- Validation: `npm test -- src/lib/__tests__/firebaseIdentityPolicy.test.js` passed (8 tests); `npm test` passed (349 tests across 28 files); `npm run lint -- --no-ignore`, `npm run typecheck`, `npx tsc --noEmit --strict --target ES2022 --moduleResolution bundler --module esnext base44/shared/firebaseIdentityPolicy.ts`, and `npm run build` passed. The build emitted existing missing-Base44-environment, CSS import-order, and chunk-size warnings. `npm ci` reported no vulnerabilities.
- Deno itself and the Firebase workflow's preflight scripts are unavailable in this checkout, so the exact Deno command and those preflights were not rerun locally. The provided workflow is scoped to `feat/firebase-phase1-foundation`; this task branch is `copilot/fix-github-actions-job-another-one`, so no exact-head rerun of that workflow is claimed. CodeQL status remains unverified.
- No PR was created, and no Base44 publish/deploy or production data change was performed. Next: verify the commit is applied to the Firebase phase-1 branch and rerun its workflow, including the Deno check and preflights.
