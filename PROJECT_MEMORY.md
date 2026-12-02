# Zabella Project Memory

> **Purpose:** A durable, non-sensitive engineering handoff for coding sessions.
> **Authority:** `AGENTS.md` remains the single source of truth for project rules. This file records verified project state; it does not override governance or code.
> **Snapshot date:** 2026-11-25
> **Snapshot baseline:** default branch `main`, commit `aed301d3b87ddc3a9d247322389913a6a6db4139`
> **Current documentation branch:** `docs/project-memory` (this memory change is not merged into `main`).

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
- No `CarePreferenceMemory` entity or completed user-facing memory-management feature was verified in the inspected main-branch files.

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


---

## 10. Current integration audit — 2026-12-03

### Verified Base44 and external connections

- Base44 app: `DermAura`, app id `6a4d6b6799f917a5e0c8e6ac`.
- GitHub source-repository connection to `Zubayda1990/dermaura`: connected and active; push permission and webhook are active. This is distinct from the optional Base44 GitHub API connector, which is not connected and is not required for repository sync.
- Google Drive connector: connected and active with read-only scope. The code paths `searchDriveKnowledge` and `prepareDriveEvidence` are admin-only; they produce discovery/evidence-preparation candidates and do not approve or publish patient evidence.
- Google Sheets connector: connected and active with spreadsheet write scope. `saveContactInquiry` contains the contact-inquiry create/append path. No live write was run in this audit.
- ChatGPT's GitHub connector is a separate development connection.
- Base44 Workflows entitlement was reported unavailable in the audited app plan. Do not depend on Base44 Workflows for required scheduled behavior.
- Connector authentication/configuration was verified, but a real Drive search and Sheets write were not exercised. Do not claim end-to-end transaction success.

### Current baseline and branch inventory

- The audited GitHub `main` head is `e642b2a1d78cdcecb001f4ede870e7a226770e68`, matching the Base44 version identifier observed in the live app audit.
- The initial audit found 14 open PRs. Follow-up PRs #53, #54, and #56 bring the current open count to 17 after PR #55 was merged. PRs #52 and #54 are superseded predecessors of #56 and must not be merged separately. Exact-head CI states, branch relationships, duplicated changes, and dependency order are documented in `docs/integrations/INTEGRATION_MAP.md`.
- Key current findings:
  - PR #39 claim-version semantics: current CI succeeds; branch is 8 commits ahead and 2 behind main; it must precede the overlapping #41 finalization.
  - PR #37 evaluation gates: current two workflows succeed; branch is 27 ahead and 3 behind main; #38 is stacked on it.
  - PR #38 central agent runtime: stacked on #37; current two workflow runs are `action_required`; it is not released to main/Base44.
  - PR #41 bilingual permitted interpretations: diverged from current #38 base (37 ahead / 38 behind); it requires reconciliation after #39 and final #38.
  - PR #46 security dependency remediation: ready for review and mergeable by metadata, but its four current workflow runs are `action_required`; no merge should occur until workflow approval/action, reruns, and human review are complete.
  - PR #51 fail-closed product screen overlaps behavior already ported into #38; reconcile one canonical implementation rather than merging both copies.
  - PR #52 and PR #54 are superseded predecessors of current-main PR #56; do not merge either old copy.
  - PR #53 is this documentation-only integration map and project-memory refresh; its refreshed Governance workflow passed.
  - PR #55 was merged to main at `015b57a7c4ea9e9bf40cf60840d50296eebd70eb`; both Governance and Application CI passed on the exact head.
  - PR #56 is the current-main no-evidence UX fix following PR #55; its exact-head Governance CI was in progress at the last refresh.
  - PR #44 overlaps dependency audit work with #46; reconcile workflow and lockfile changes once.
  - PR #16 preference memory has a failing current validation workflow and remains gated off pending engineering and independent privacy review.
  - PR #5 and #6 are a separate stacked UI-type cleanup; #33 overlaps the central Problem Solver direction; #31 and #43 are documentation/reference branches requiring freshness checks.
- No human review submissions were recorded on key PRs #46, #39, #52, #38, #41, or #51 at the time of this audit.
- Successful CI is not evidence of merge, Base44 synchronization, authenticated runtime correctness, or scientific approval.

### Integration order and release boundary

Follow `docs/integrations/INTEGRATION_MAP.md` as the current PR integration plan. Do not merge all open PRs in one batch. Resolve security checks and review-version semantics first, refresh #37 then validate #38, reconcile #41 after its dependencies, and port overlapping product-screen behavior only once. Keep #16 blocked. Reconcile #44 with #46 and preserve the independent #5 → #6 stack.

This audit and the documentation branch did not merge any PR, force-push, publish/deploy Base44, or change patient, knowledge, reviewer, or contact records. The source connection is active, but pending PR code is not thereby live in the clinic.


### Follow-up findings after the initial audit — 2026-12-03

- PR #54 is the current-main replacement for PR #52. Its exact head passed Governance hardening: unit tests, ESLint, Vite production build, protected review/retrieval Deno checks, and informational TypeScript diagnostics. The no-input CTA remains unchanged.
- PR #55 addresses a verified duplicate `web.contact.message` key in both locale objects. The duplicate made the later value override the long contact-page message and produced TS1117 diagnostics. The change introduces `web.contact.description`, updates the Contact page, and adds an AST-based duplicate-key regression test. Its exact-head CI must pass before merge.
- PR #16's historical validation log shows 123 tests passed, ESLint passed, Deno backend checks passed, and Vite build passed; the final static-check enforcement step failed due broad repository-wide TypeScript diagnostics. The duplicate translation key was one of those current-main baseline errors and is addressed by #55. PR #16 still has major branch divergence and privacy gates; it remains blocked.


### Integration state after merge — 2026-12-03

- PR #55 was squash-merged into main at `015b57a7c4ea9e9bf40cf60840d50296eebd70eb`. The merge corrects the duplicate translation key and includes the AST regression test. The exact-head Governance and Application CI workflows both succeeded before merge.
- PR #56 replaces stale PRs #52 and #54 by reapplying the no-reviewed-evidence navigation fix on top of the post-#55 main head. It preserves the no-input assessment route and leaves the clinical evidence gate unchanged. Its Governance run must pass before merge.
- PR #53's refreshed documentation head `cdb61199290b7eb88ba7732bfcca47826e46d4ab` passed Governance hardening checks. It now records PR #55 as merged and #56 as the current replacement branch.
- Do not merge #52 or #54; close them as superseded after #56 is accepted. No Base44 publish/deploy has been performed.
