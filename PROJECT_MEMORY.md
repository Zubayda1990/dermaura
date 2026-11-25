# Zabella Project Memory

> **Purpose:** A durable, non-sensitive engineering handoff for coding sessions.
> **Authority:** `AGENTS.md` remains the single source of truth for project rules. This file records verified project state; it does not override governance or code.
> **Snapshot date:** 2026-11-25
> **Snapshot baseline:** default branch `main` after project-memory merge, commit `87cff25531363e89c2b6e7649e6b2c77cf857184`
> **Documentation history:** `docs/project-memory` was merged into `main` through PR #15. The current preference-memory implementation and this status update remain on `feat/user-preference-memory` until reviewed.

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

- Agent: `zabella_clinic_advisor`.
- `base44/agents/zabella_clinic_advisor.jsonc` — agent instructions, tool configuration, and platform memory settings.
- Configured tools include:
  - `getGovernedKnowledge` — server-side governed evidence retrieval. This remains the only evidence source for factual patient-facing skincare claims.
  - `getAgentContext` — authenticated user's structured context and temporal observations.
  - `screenTonightProduct` — ingredient-level screening against user context; its result is not a guarantee and does not replace governed evidence.
- `base44/functions/getAgentContext/entry.ts` — authenticates the requester, derives the user from `base44.auth.me()`, and queries the caller's own `SkinProfile`, `SkinFactorLog`, and `SymptomLog` records.
- Other backend functions and entities must be inspected before changing behavior. Do not infer unlisted APIs or schemas.

### Existing data entities relevant to personalization

- `SkinProfile` — includes skin profile/intake fields and sensitive fields such as medical history, medications, allergies, scan image URL, assessment results, and routine data.
- `SymptomLog` — user-reported symptom observations.
- `SkinFactorLog` — user-recorded contextual factors.
- Existing profile and log records are not interchangeable with consent-based preference memory.

## 4. Agent evidence and safety contract

The current agent configuration requires the following:

- Use `getGovernedKnowledge` for factual skincare evidence; do not use general model knowledge, web results, direct entity reads, or memory as substitutes for reviewed evidence.
- Only eligible records with normalized status exactly `approved` or `conditional` can support factual answers, within their recorded interpretation limits.
- Preserve the distinct decision outcomes: `ANSWER`, `CLARIFY`, `INSUFFICIENT_EVIDENCE`, and `ESCALATE`.
- Do not diagnose, prescribe, recommend medication changes, or present a skin scan as disease confirmation.
- Escalate potentially serious, worsening, or unusual symptoms to an appropriate healthcare professional.
- Temporal observations are associations only, not causes or diagnoses.
- Never weaken evidence gating, reviewer requirements, authentication, authorization, or audit controls for a demo.

## 5. Current memory capabilities and target design

### Verified current state at the snapshot

- The agent configuration contains `memory_config.enabled: false`.
- The agent is configured with `include_other_conversation_context: false`.
- The assistant UI loads and lists the user's prior agent conversations; this is conversation history, not a separately governed preference-memory feature.
- `getAgentContext` retrieves user-owned structured context for a signed-in user. It is not the new preference-memory system.
- No `CarePreferenceMemory` entity or completed user-facing memory-management feature existed on the main-branch snapshot used for this design.

### Feature-branch implementation status (not merged)

- The isolated branch `feat/user-preference-memory` contains an initial implementation of the preference-only memory flow.
- Added `CarePreferenceMemory` schema with an admin-only entity boundary; frontend users cannot read/write the entity directly. Backend functions derive the owner from `auth.me()` and use an owner-specific filter.
- Added `manageCarePreferenceMemory` for get/save/withdraw/delete and `getCarePreferenceMemory` for agent-only read access.
- Added `CarePreferenceMemoryPanel` to Settings and configured the agent to retrieve preferences for presentation only.
- Added policy tests for consent gating, allowed preference values, current adult age-range eligibility, owner scoping, duplicate rows, current-consent versioning, and output minimization.
- Added `docs/privacy/care-preference-memory-readiness.md` and `docs/privacy/care-preference-memory-consent-draft.md` as unapproved review worksheets. They document Jordan PDPL matters, controller/DPO and DPIA questions, processors/transfers, retention, user rights, security, and consent disclosure fields.
- The feature is deliberately **disabled**: `CARE_PREFERENCE_MEMORY_ENABLED`, consent-copy approval, retention-policy approval, and data-transfer review gates are all `false`. The agent retrieval function returns unavailable without reading preference values. The management function may read only the signed-in owner's record existence and consent state while disabled so the user can still withdraw consent or delete existing records; it does not return preference values. Saving remains blocked while the gates are closed.
- Both backend endpoints set `Cache-Control: no-store, private` and `Pragma: no-cache` on responses. Re-consent preserves the prior `withdrawn_at` timestamp as a historical event; it no longer writes an empty string into a date-time field. New consent still records a fresh `consented_at` timestamp.
- The current age eligibility check reads the existing self-reported `SkinProfile.age_range` enum; it is not independent age verification. Do not enable this feature for production until the product's age-assurance requirements are reviewed and satisfied.
- The current PR #16 contains 12 feature/privacy files. The duplicate workflow file was removed from this branch because GitHub requires a pull-request workflow to exist on the default branch before it can run for PR events.
- **PR #17 — CI workflow infrastructure:** merged into `main` on 2026-11-25. Merge commit: `9593c7b963f9c3322d3438223cd4fad03208765b`. The workflow `.github/workflows/preference-memory-validation.yml` is now present on `main`; it runs `npm ci`, `npm test`, lint, frontend typecheck, Deno backend checks, and production build for relevant pull requests.
- The latest validation run for PR #16 is GitHub Actions run `45690123085` on head `c670308809b1c0cf660b4c8af857c989e40bfdfd`: overall **failure** because the repository-wide frontend TypeScript check reported 336 diagnostics across many components/pages/libraries.
- A temporary no-op baseline PR #18 from `main` ran the same workflow (run `45690481005`). Comparing the exact TypeScript diagnostic messages from the baseline run and PR #16 found **336 in each, with zero added and zero removed diagnostics**. Thus the TypeScript errors are already present on `main` and are not introduced by the preference-memory PR. PR #18 was closed after the comparison and was not merged.
- No TypeScript diagnostic names the new preference-memory component, shared policy, or backend memory functions. The `Settings.jsx` diagnostics point to the existing BrandLogo and delete-button usage.
- The same run passed `npm ci`, all 123 Vitest tests across 12 files, ESLint, Deno checks for the three memory backend files, and the Vite production build. The final workflow gate intentionally remains failed because TypeScript did not pass.
- `npm ci` reported 13 dependency vulnerabilities (8 moderate, 5 high); advisory details still need triage. Do not run `npm audit fix --force` or broad dependency upgrades without a separate reviewed change.
- The production build succeeded but warned that `VITE_BASE44_APP_ID` is not set, so the artifact is not a Base44 runtime/deployment validation; it also reported existing CSS import-order, outdated Browserslist data, and chunk-size warnings.
- The workflow on `main` was updated after PR #17 to continue through Deno and build after a frontend TypeScript failure, then fail at the final static-check gate. The latest check outcome is available at https://github.com/Zubayda1990/dermaura/actions/runs/45690123085.
- This branch has not been merged, deployed, or runtime-tested in Base44. Treat the implementation as review-candidate code, not a live feature.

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

**Not enabled or deployed.** The implementation exists only on `feat/user-preference-memory` as a review candidate. Its feature and privacy gates remain closed, no preference records have been created by this change, and it is not part of `main` or the deployed Base44 app. Consent and privacy documents are unapproved worksheets, not legal sign-off.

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

- Current `main` baseline after PR #15: `87cff25531363e89c2b6e7649e6b2c77cf857184` — `docs: add persistent project memory`. The earlier pre-merge baseline was `aed301d3b87ddc3a9d247322389913a6a6db4139`.
- Repository metadata reported `main` as the default branch.
- This snapshot is historical. Always refresh GitHub and Base44 state before relying on it in a later session.

### Known pull requests and blockers at the snapshot

- **PR #2 — governance qualification hardening:** open, Draft, and unmerged at the last inspected state. Its stated scope includes reviewer credentials, independent verification, multidisciplinary decisions, audit commitment, and strict evidence eligibility. The review report supplied in the current work session states that the inspected portions did not establish a confirmed vulnerability, but the full `record-review-action` authentication path was not verified because the reviewer could not inspect the entire file. Treat that handler's security status as **unverified**, not safe or vulnerable.
- **Issue #3 — legacy evidence reconciliation:** tracks seven legacy approved claims whose claim-level `evidence_status` and source `identity_verification_status` were missing in the recorded live audit. Do not automatically backfill, revoke, or change claims. Qualified human source/claim review is required before activating the strict gate for those records.
- **PR #14 — final TypeScript cleanup:** open Draft and unmerged in the last inspected metadata. Its PR description reports 119 tests across 13 files, lint, build, and zero repository-wide TypeScript diagnostics on its stacked head. This is PR-reported CI evidence, not a test run on `main`; the branch chain is not already in `main` or proof of the deployed app's state.
- PRs #13 and #12 are preceding stacked type-cleanup changes. Verify the live PR chain before rebasing, merging, or changing branch relationships.
- **PR #15 — project memory documentation:** merged into `main` on 2026-11-25. Merge commit: `87cff25531363e89c2b6e7649e6b2c77cf857184`. The three expected files were re-fetched from `main` after merge. No Base44 publish/deployment was performed.
- Other governance/security/type cleanup branches may exist. Query GitHub rather than relying on this list.

### Release controls

- No merge, Base44 publish, deployment, production migration, or production-record change was performed as part of creating this memory.
- Do not merge or deploy based solely on green CI where separate evidence, reviewer, privacy, or runtime prerequisites remain.
- GitHub pushes can affect the connected Base44 Builder. Keep changes on a clearly named branch and open a reviewable pull request.

## 8. Next actions

1. Decide how to handle the verified 336-error TypeScript baseline on `main`: repair it separately, or approve a documented baseline-aware check policy. Do not suppress new memory-feature type errors; keep tests, lint, Deno, and build blocking.
2. Complete backend security review and integration tests for authentication, owner isolation, duplicate/concurrent saves, withdrawal, deletion, cache headers, and processor/backup erasure.
3. Obtain review from the responsible controller/DPO and qualified Jordanian counsel on the privacy readiness checklist. Verify processor/subprocessor identities, locations, retention, and transfer safeguards before approving any consent notice.
4. Resolve the product's age-assurance and legal-capacity approach. The existing self-reported `SkinProfile.age_range` is not independent age verification.
5. Continue the independent PR #2 security review: the `record-review-action` authentication path remains unverified until the full handler and tests are inspected.
6. Keep Issue #3 as a human-governed evidence reconciliation prerequisite.
7. Keep all preference-memory release gates OFF; review any future merge and Base44 deployment separately.

## 9. Change log

- 2026-11-25 — Initial project memory and architecture decision log created on `docs/project-memory`; `CLAUDE.md` updated; PR #15 merged to `main` as `87cff255`.
- 2026-11-25 — Initial user-preference-memory implementation added on isolated branch `feat/user-preference-memory`, with Draft PR #16. It remains disabled behind privacy/retention/data-transfer approval gates and has not been merged or deployed.
- 2026-11-25 — Added no-store response headers, minimized disabled-mode field projections, checked lifecycle operation results, preserved historical withdrawal timestamps on re-consent, aligned Base44 SDK imports with the lockfile, and added unapproved Jordan privacy-readiness and consent-draft worksheets. No user data was processed.
- 2026-11-25 — CI run `45690123085`: npm install, 123 tests, ESLint, Deno backend checks, and Vite build passed; overall gate remained failed due 336 repository-wide TypeScript diagnostics. Temporary main-baseline run `45690481005` produced the exact same 336 diagnostic messages (zero added/removed), confirming these are pre-existing on `main`; temporary PR #18 was closed without merging. No diagnostics named the new preference-memory files. npm audit summary reported 13 dependency vulnerabilities (8 moderate, 5 high); details pending triage.
- 2026-11-25 — PR #17 merged to `main` as `9593c7b9`; the validation workflow is now available in the default branch.
- 2026-11-25 — Added a malformed-stored-value policy test to PR #16 to trigger its newly available validation workflow. Results pending; no test success is claimed.
