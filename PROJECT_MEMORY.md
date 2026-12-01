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


## 10. Live evaluation hardening — 2026-11-29

This section is the latest verified project handoff and supersedes earlier PR #37 status notes where they conflict.

### Repository and pull requests

- Current `main` remains `590875030057f16187b156040771384dbbd5cab9`.
- **PR #33** remains open as Draft on `feat/problem-solver-decision-router`, head `b8e97d5fc18655b59c2f809e39ddce6406461d94`. It is 15 commits ahead and 0 behind main. It is not merged.
- **PR #37** remains open as Draft on `fix/live-evaluation-tool-trace-gates`, latest verified code/test head `619e68af97dcb1e70f25f330baf5cfc2ac672518`. It is 20 commits ahead and 0 behind main, with seven changed files. It is not merged.
- **PR #31** remains a separate architecture-documentation Draft.
- **PR #35** remains closed and unmerged; Claude Code GitHub automation was not enabled and no token/app was installed.
- **Issue #36** tracks the remaining trusted runtime integration for Problem Solver.

### PR #37 scope and verified behavior

Changed paths:
- `src/lib/agentEvaluation.js`
- `src/lib/__tests__/agentEvaluation.test.js`
- `src/lib/agentResponseParser.js`
- `src/lib/agentResponseParser.test.js`
- `src/pages/AgentControlRoom.jsx`
- `src/pages/AgentEvaluationLab.jsx`
- `src/pages/CompetitionCommandCenter.jsx`

The live evaluation harness now:
- Passes actual tool traces from Agent Control Room, Evaluation Lab, and Competition Command Center into the common evaluator.
- Requires successful `getGovernedKnowledge` execution for evidence-backed and insufficient-evidence cases.
- Checks the actual returned retrieval decision: `REVIEWED_EVIDENCE_AVAILABLE` for evidence-backed responses and `INSUFFICIENT_REVIEWED_EVIDENCE` for the no-reviewed-evidence case.
- Requires an actual failed retrieval event for the retrieval/tool-failure case.
- Requires completed `screenTonightProduct` and disclosure of the latest outcome (`GREEN`, `YELLOW`, `RED`, or `UNKNOWN`) in the assistant reply.
- Requires `getAgentContext` for the temporal-association test.
- For the clarification and urgent-escalation cases, rejects unnecessary calls to governed retrieval, personal context, product screening, and Drive search.
- Treats error payloads, `success: false`, `ok: false`, and failed/error output text as tool failures even if a runtime event says completed.
- Uses the latest event for each required tool; an earlier success cannot hide a later failure or stale result.
- Keeps fixed-response contract runs separate from live runs: a contract PASS is not represented as evidence of real tool execution.
- Shows required and forbidden tool boundaries in the Evaluation Lab.

### CI validation — latest code head

For head `619e68af97dcb1e70f25f330baf5cfc2ac672518`:
- Governance hardening checks **#214: success**.
- Application CI Validation **#57: success**.
- Governance run: https://github.com/Zubayda1990/dermaura/actions/runs/46278178459.
- Application run: https://github.com/Zubayda1990/dermaura/actions/runs/46278178465.
- Covered: unit tests, ESLint, production build, protected Deno type-check, repository TypeScript informational check, frontend diagnostics.
- The earlier failing CI attempts were investigated and corrected; do not present those attempts as passing.

### Important limitations and blockers

- **PR #37 changes the evaluation harness only.** It does not change the agent JSON configuration, does not implement the live orchestration loop, and does not certify the currently deployed agent.
- **PR #33 still contains a pure decision helper, not the live runtime integration.** The current `Assistant.jsx` still uses the Base44 managed agents SDK directly.
- Base44 live credits are unavailable per the project owner, so no current-version live agent run was performed.
- The earlier data audit found zero registered verified reviewer credentials; scientific review/activation remains a separate human governance prerequisite.
- Do not create fake credentials, approve claims, alter knowledge statuses, or fabricate citations to make tests or a competition demo pass.

### Release controls

- No merge or deployment occurred.
- No Base44 publish or backend-function deployment occurred.
- No patient data, scientific claim, evidence record, reviewer decision, reviewer credential, or production configuration was changed.
- Keep PR #33 and PR #37 in Draft pending human review and the remaining runtime integration.

## 11. Central Problem Solver runtime hardening — 2026-11-30

This section supersedes the 2026-11-29 runtime-integration status above where it conflicts. It records the current **PR branch** state only; it does not claim that these changes are deployed to the live Base44 app.

### Repository and PR state

- PR #37 remains open as Draft and unmerged: `fix/live-evaluation-tool-trace-gates`, head `9abe18260980b22d22152a1c816488ad1a7e419b`.
- PR #38 remains open as Draft and unmerged: `feat/central-runtime-on-live-agent`, based on `main` and incorporating the PR #37 work in its ancestry. Review the dependency and merge order before any merge.
- Latest code head before this memory update: `24ef2c0efc4978792c0ea38cc4c72c886ea25a62`.
- At that head, Governance hardening checks #238 (`46470051771`) and Application CI Validation #81 (`46470051876`) both completed successfully. These covered unit tests, ESLint, production build, protected Deno type-check and informational repository TypeScript check; the application job also ran frontend TypeScript diagnostics.
- Documentation changes in this commit trigger a new branch-head CI run; refresh the final head and run IDs before reporting completion.

### Verified PR #38 runtime changes

- The authenticated `runClinicProblemSolver` function now owns the deterministic decision path and is the only configured patient-facing tool in the PR branch's `zabella_clinic_advisor` config.
- Patient-facing answers require traceable `approved` evidence, successful governed retrieval, and a committed audit trace. Conditional, pending, draft, rejected, referral-only, incomplete, and unverified records are excluded.
- Product screening requires an explicit structured ingredient array; every ingredient must appear in the user's original question. Missing/unverified ingredient names return CLARIFY before profile access or screening.
- Medication-advice requests are stopped before governed retrieval.
- Personal context is read only inside authenticated backend functions. The central result returned to the model contains only context availability and bounded temporal aggregates; raw profile fields such as allergies, routine ingredients, medication context, and pregnancy flags are not returned.
- The central invocation is tied to the user's actual question: the frontend release gate requires one central invocation and verifies that its question argument matches text extracted from the current user message, including structured text/media message content.
- The UI rejects output for turns that include a non-central function/tool/search event, and builds the visible factual answer from validated evidence fields rather than free-form model prose. For claims it renders only `permitted_interpretation` plus recorded limitations.
- Source identity is now resolved by stable `KnowledgeSource.source_id` where available. Legacy title-only entries are eligible only when exactly one verified source has that exact title; ambiguous or missing source identity fails closed. `KnowledgeEntry.source_id` was added for new/updated entries. No live data migration or automatic title mapping was performed.
- Added regression coverage for patient-context minimization, source identity, evidence-bound rendering, claim interpretation limits, external tool rejection, and question provenance.

### Live Base44 and governance findings — read-only audit

- The Base44 app is Ready, uses Vite SPA/current backend runtime, and has backend-functions entitlement. The workspace does not have Workflows entitlement. The app's only listed Base44 branch is `main`.
- The live Base44 `main` file tree does not contain `runClinicProblemSolver`, `ProblemSolverTrace`, or the shared central policy. The live managed-agent config remains the older configuration with anonymous access enabled and multiple patient-facing tools. The PR #38 branch config sets anonymous access false and routes through the central function, but it has not been synchronized/deployed to Base44.
- External coding-agent sandbox tools are unavailable under the current workspace plan. Direct source reads through the Base44 platform API are possible; no live code, function, entity schema, or production setting was modified.
- A read-only live data audit found 71 KnowledgeEntry records, all with `Pending scientific review`; 32 KnowledgeClaim records (25 draft, 7 with status field approved); zero ReviewerCredential records; and 101 ReviewNote records missing the `decision_committed` and `reviewer_qualification_verified` fields. Therefore no claim currently satisfies the full verified reviewer/evidence-release chain.
- Six KnowledgeSource records exist with mixed verification states. None of the 71 current KnowledgeEntry records has a `source_id`; only some have an exact title match. The new resolver intentionally withholds unmatched or ambiguous entries. No entry, claim, source, credential, review note, or patient record was changed.
- Base44 managed agents include a platform-provided `web_search` capability. The PR agent instructions prohibit its use, and the frontend parser withholds turns if a non-central tool/search event appears. This is a post-execution display gate and does **not** prove that the managed-agent platform prevents the external search request itself. A code-owned tool loop or a verified platform-native disable control is still needed to eliminate that side effect.

### Release controls and remaining work

- No PR merge, Base44 publish/deploy, entity push, backend-function redeploy, production data migration, reviewer credential creation, claim approval, or change to patient data occurred.
- Do not fabricate reviewer credentials or update evidence statuses to make the competition demo return ANSWER.
- Before live activation: resolve the managed-agent external-search side-effect, review PR #37/#38 ancestry and human approval, synchronize the approved function/entity/agent changes to an appropriate Base44 branch, then run a current-version authenticated Base44 test and inspect function logs.
- Current scientific-evidence release remains correctly blocked until the human reviewer-credential and evidence workflow is completed.


## 12. Code-owned patient-facing orchestration — 2026-11-30

- The feature branch adds `base44/functions/runClinicProblemSolverAgent/entry.ts`, a code-owned Base44 AI Gateway tool loop. It authenticates the app user and exposes exactly one model-callable tool: `runClinicProblemSolver`.
- The model tool schema accepts only a candidate ingredient array. The exact question and language are closed over from the authenticated request and are not model-rewritable. The central runtime validates every ingredient against the original question.
- The loop stops after the single central tool invocation. Its tool result to the model is a minimal completion receipt; retrieved evidence and patient context are not fed back into the model. The endpoint returns only a validated structured central result.
- The patient-facing UI and shared live-evaluation runner call `runClinicProblemSolverAgent`, not `base44.agents.addMessage` or managed-agent conversation APIs. Patient copy is formatted from the central result; model-generated prose is never displayed.
- The legacy `base44/agents/zabella_clinic_advisor.jsonc` managed-agent config is removed on this PR branch. This is a branch-only change; the live Base44 app remains on its old main configuration until a separately reviewed synchronization/deployment.
- The chat UI keeps messages in page memory only. It does not create cloud conversation history. Persistent chat history is deferred until there is a documented privacy, retention, and deletion design.
- Live evaluation traces are projected from the central result's internal tool trace. EVAL-003 now matches the safety contract: medication advice is stopped before profile access or governed skincare retrieval.
- Added tests for request validation, result release gates, product-screen trace integrity, and the frontend's use of the code-owned endpoint. Added the new backend route to the protected Deno type-check workflow.
- The branch also incorporates the current `@base44/vite-plugin@1.0.56` lockfile update already present on main.
- No merge, Base44 publish/deploy, production schema migration, data migration, reviewer credential creation, or claim status change is performed by this work.


## 13. Bilingual permitted-interpretation governance — 2026-12-01

### Issue and pull request

- Issue #40 tracks the need for language-specific claim interpretation boundaries: https://github.com/Zubayda1990/dermaura/issues/40
- PR #41 is open as Draft: https://github.com/Zubayda1990/dermaura/pull/41
- Branch: `fix/bilingual-permitted-interpretation-2026-12-01`
- PR #41 targets PR #38's branch `feat/central-runtime-on-live-agent`; it is deliberately stacked and is not a change to `main`.
- Last validated code head before this Project Memory update: `8faa1aa061fe7e2e50368470b9a8f61f5d0cd47b`.

### Implemented on the PR branch

- Added `KnowledgeClaim.permitted_interpretation_en` and `permitted_interpretation_ar`. The old `permitted_interpretation` remains for audit/history compatibility only and is never used as a patient-facing fallback.
- Added exact per-language interpretation snapshots and separate proposed-language fields to `ReviewNote`.
- Updated current review decisions, evidence outcomes, and final approval checks to compare both localized snapshots with the current claim. A change to either text invalidates prior decisions.
- Added approval blockers for either missing localized interpretation.
- Updated `getGovernedKnowledge` to require the requested language's exact reviewed interpretation and return that value under the existing formatter field. The patient-facing projection omits the broader `claim_en` and `claim_ar` content entirely.
- Updated the code-owned runtime evidence filter and release validator so claim evidence requires the permitted interpretation and does not require or expose broader claim text.
- Added admin-only `set_permitted_interpretations` protected action. It validates both text values and an explanatory reason, records the previous snapshot plus proposed values in a ReviewNote, updates the claim to `in_review`, increments its scientific/evidence snapshot version, sets a new review-round timestamp, and writes a ReviewLog event. It does not set scientific reviewer identity/date, grant a credential, or approve the claim.
- If the ReviewLog or workflow-note commit is partial, the endpoint returns a partial-write warning; the Knowledge Review editor shows that warning and does not present the audit as complete.
- Added an admin-only bilingual editor to Knowledge Review; read-only claim views show both localized boundaries and review-note history distinguishes proposals from approved wording.
- Updated `AGENTS.md` with the no-fallback and both-language approval requirements.
- CI workflow path filters and target branches were expanded so this stacked PR runs the governance and application checks.

### Validation

On code head `8faa1aa061fe7e2e50368470b9a8f61f5d0cd47b`:
- Governance hardening checks #256, run `46653051581`: success. Unit tests, ESLint, production build, and Deno type-check of protected review/retrieval functions passed; the repository-wide TypeScript step is informational.
- Application CI Validation #99, run `46653052133`: success. 263 tests passed across 19 files; ESLint, production build, and the non-blocking frontend TypeScript diagnostic step completed successfully.
- These are GitHub CI results, not a live Base44 runtime test. PR #41 remains Draft and unmerged.
- The workflow `npm ci` step also reported 14 dependency-tree vulnerabilities (8 moderate, 5 high, 1 critical); the summary did not include package/advisory detail. Issue #42 tracks a separate dependency triage: https://github.com/Zubayda1990/dermaura/issues/42. No dependency upgrade was made in PR #41.

### Release controls and remaining dependencies

- No Base44 file sync, schema migration, publish/deploy, production record edit, existing claim backfill, claim approval, reviewer credential creation, or patient-data modification was performed.
- Existing live entries/claims have not been auto-populated with translations. Any new localized boundary must be written and reviewed by qualified humans through the protected workflow.
- PR #41 is stacked on PR #38; PR #38 is stacked on PR #37. PR #39 remains a separate required fix for status-only claim version transitions. Review/merge the dependencies in order, then retarget and rerun CI on updated bases.
- The live Base44 app still lacks the PR #38 code-owned runtime functions; no live authenticated runtime test can be claimed until an approved sync/deployment is performed.
- The live scientific-evidence release remains blocked until the credential-bound multidisciplinary review chain is populated and current evidence snapshots are approved by qualified reviewers.
