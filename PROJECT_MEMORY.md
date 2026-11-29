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


## 10. Engineering update — 2026-11-29

> This section is the newer verified handoff and supersedes older PR/main snapshots above where they conflict. It does not override `AGENTS.md`.

### Current repository and pull requests

- Verified `main` head: `590875030057f16187b156040771384dbbd5cab9` — `Update base44 packages`.
- **PR #34** is merged; it corrected competition-readiness wording so evidence and governance are Partial rather than overstated as complete.
- **PR #33** remains open as Draft on `feat/problem-solver-decision-router`. It now includes current `main` commit `590875030057f16187b156040771384dbbd5cab9`; latest synchronization merge commit: `e922ad1e1c56651d1c866414391155a5ad649925`.
- **PR #31** remains open as Draft. Its architecture inventory is internal documentation, not operational telemetry or proof of readiness.
- **PR #35** (Claude Code GitHub agent setup) is closed and unmerged. Its workflow and setup guide are not on `main`; no Claude GitHub App or token has been enabled.
- **Issue #36** tracks the remaining live Problem Solver integration and current-version verification: https://github.com/Zubayda1990/dermaura/issues/36.
- PR #33 was three commits behind before synchronization; this was resolved by a non-force merge of `main` into the feature branch. The branch now compares as 14 commits ahead and zero behind current `main`. It remains Draft and unmerged.

### Verified PR #33 change and validation

Changed paths on PR #33:
- `src/lib/problemSolverDecision.js`
- `src/lib/problemSolverDecision.test.js`
- `docs/competition/PROBLEM_SOLVER_CONTRACT.md`
- `src/components/competition-demo/DecisionLoop.jsx` (existing decision-boundary explanation)

The pure decision helper now:
- Prioritizes a safety signal over missing question text, clarification, and retrieval.
- Consumes the actual `getGovernedKnowledge` response envelope rather than invented camelCase-only evidence fields.
- Requires the exact `REVIEWED_EVIDENCE_AVAILABLE` decision and a non-empty evidence array.
- Requires every returned record to have a record id, source title, and source locator.
- Requires KnowledgeClaim records to carry source id, quote, direct evidence status, and a verified locator.
- Allows `approved` records; allows `conditional` records only with a recorded applicability condition and an explicit trusted orchestration confirmation keyed by record id.
- Fails closed on failed/empty retrieval, pending/draft/unknown records, unknown record types, missing provenance, and a mixed result containing any ineligible record.

**Critical limitation:** the pure helper remains not wired into the live Base44 `zabella_clinic_advisor` execution path. `src/pages/Assistant.jsx` still uses the Base44 agents SDK directly. Do not describe PR #33 as end-to-end runtime enforcement or live agent certification. The safety and conditional-condition flags must be produced by a trusted orchestration layer; model-authored values must not be treated as trusted.

Latest CI for PR #33:
- Workflow: Governance hardening checks, run #203, after merging current `main` into the feature branch.
- Commit: `e922ad1e1c56651d1c866414391155a5ad649925`.
- Result: **success**.
- Verified steps: `npm test`, `npm run lint`, `npm run build`, Deno type-check of protected review and `getGovernedKnowledge` functions, and informational `npm run typecheck`.
- Run URL: https://github.com/Zubayda1990/dermaura/actions/runs/46276485692.
- Earlier run #201 also passed on the pre-sync source commit.

### Base44 and governance blockers

- Base44 live message credits are unavailable per the project owner; current-version live agent tests have not been run.
- Base44 app status was previously confirmed Ready, but no publish/deploy was performed for this work.
- Base44 data audit observed 32 KnowledgeClaim records (25 draft, 7 marked approved), 71 KnowledgeEntry records pending scientific review, zero ReviewerCredential records, and 48 blocking ReviewRequirement records (35 assignment_pending, 13 required). A claim marked approved is not eligible merely from that status; the existing server-side current-credential, audit, source, and evidence-preparation gates remain mandatory.
- The latest stored AgentEvaluationRun records are historical, with the latest visible run dated 2026-11-18. They are not evidence for the current code/app version.
- Do not create reviewers, credentials, approvals, claim changes, or evidence data to make a demo pass.

### Release and next action

- No merge, Base44 publish/deploy, production migration, production-data change, knowledge-status change, reviewer decision, or credential change was performed.
- Keep PR #33 Draft. Next engineering work is to design and implement a trusted runtime orchestration path that calls the governed retrieval function, derives safety/context signals in trusted code, and applies the deterministic decision contract without relying on model-supplied truth. This runtime integration requires the necessary Base44 backend entitlement and fresh tests.
- After runtime integration: run new live evaluations against the exact current agent/app version, record trace/run ids, update PR #33, rebase it against current `main`, and seek human review before any merge or publish.


## 11. Latest branch synchronization — 2026-11-29

- **Verified:** current `main` is `590875030057f16187b156040771384dbbd5cab9`.
- **Verified:** `feat/problem-solver-decision-router` was advanced with a two-parent merge commit `e922ad1e1c56651d1c866414391155a5ad649925`, whose parents are current main and previous PR head `361f1a51c94d2d3e3086bf7e567d75b6ef40341a`. The branch update was a normal fast-forward update (no force push).
- The PR branch compares to current main as **ahead 14 / behind 0**. GitHub still reports PR #33 as open Draft; it has not been merged.
- CI run #203 passed on the synchronized commit: unit tests, ESLint, production build, protected Deno checks, and informational TypeScript check. URL: https://github.com/Zubayda1990/dermaura/actions/runs/46276485692.
- No production publish/deploy, patient-data modification, knowledge-status change, reviewer decision, or credential change was performed.
- **Still not implemented:** the pure `decideProblemPath` helper is not integrated into the live `zabella_clinic_advisor` agent execution path. Current Base44 live credits are unavailable, so no current-version live evaluation can be claimed.
- Next action: keep PR #33 Draft; continue design/review of a trusted runtime orchestration path. Do not accept safety flags, context-completeness flags, or conditional-applicability attestations from model-authored output. Re-run the full checks after any code change, and run fresh live evaluations only when Base44 live testing is available.
