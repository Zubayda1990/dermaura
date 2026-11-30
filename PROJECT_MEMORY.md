# Zabella Project Memory

> **Purpose:** A durable, non-sensitive engineering handoff for coding sessions.
> **Authority:** `AGENTS.md` remains the single source of truth for project rules. This file records verified project state; it does not override governance or code.
> **Snapshot date:** 2026-11-30
> **Current Base44 source snapshot:** app status `Ready`; version metadata `ead985e19268dbab751f0a9a59ee8f23375dcf30` on 2026-11-30. This is source-version metadata, not independent proof of deployed backend-function runtime.
> **Project-memory documentation:** PR #15 is merged into `main`; this file is now maintained on the feature branch while PR #39 is under review.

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

- **PR #2 — governance qualification hardening:** merged into `main` on 2026-11-26 (merge commit `0608cf12763f3f95df0b6341fcd9da988da92784`). Its code adds credential-bound reviewer decisions, independent verification, least-privilege reviewer workbench access, multidisciplinary separation, audited evidence preparation, and fail-closed patient-facing retrieval.
- **PR #15 — project memory documentation:** merged into `main`. The documentation handoff is no longer an open draft.
- **PR #39 — claim-version consistency:** open Draft from `fix/review-status-version-consistency-2026-11-30` to `main`. It preserves `KnowledgeClaim.version` across status-only transitions while retaining a version increment for a new review round. Both PR workflows passed on head `dfed1a9ba89146f812a0eb02d892736268daf91c` (runs [46488197822](https://github.com/Zubayda1990/dermaura/actions/runs/46488197822) and [46488197598](https://github.com/Zubayda1990/dermaura/actions/runs/46488197598)). The repository-wide TypeScript checks remain informational and report unrelated UI diagnostics; the CI build lacks `VITE_BASE44_APP_ID`, so Base44 runtime is not validated. Human review and runtime validation remain pending.
- **Issue #3 — legacy evidence reconciliation:** remains open after PR #2 merged. Its historical description still contains pre-merge wording, but the seven legacy `KnowledgeClaim` records remain a human-governed evidence/provenance prerequisite. Do not backfill evidence status, source identity, reviewer decisions, or claim status automatically.
- **PR #37 — live evaluation tool-trace gates:** open Draft to `main`. It requires actual tool traces and real retrieval outcomes for live agent evaluations; it does not by itself replace the managed patient-facing agent.
- **PR #38 — code-owned clinic agent gateway:** open Draft and stacked on PR #37's branch `fix/live-evaluation-tool-trace-gates`. Review/merge PR #37 first, then retarget PR #38 to `main` and revalidate. This branch is not deployed.
- **PR #33 — governed problem-solver decision boundary:** open Draft to `main`; its PR description says the deterministic decision policy is not yet wired into the live managed-agent runtime.
- **PR #16 — consent-gated preference memory:** open Draft to `main`; its feature and privacy/legal release gates remain OFF. Do not enable or deploy it without the stated privacy, consent, and legal reviews.

### Current live-data and runtime snapshot (2026-11-30)

- Base44 app status: `Ready`; source version metadata matches the current GitHub `main` source snapshot `ead985e19268dbab751f0a9a59ee8f23375dcf30`. The deployed backend-function runtime version was not independently confirmed; do not equate editor/source alignment with runtime deployment.
- Live schema inspection confirms `KnowledgeClaim.status`, `evidence_status`, and `locator_verification_status` are field-locked from direct writes. `ReviewerCredential`, `ReviewNote`, and `ReviewLog` have entity-level client create/update/delete disabled.
- `ReviewerCredential` has **0 records**. Do not create sample or fabricated reviewer credentials; real reviewer accounts and independently verified credentials are required.
- Legacy `KnowledgeClaim`: **32 records** — 25 draft and 7 marked approved. The 7 legacy approved claims still need the exact source/claim evidence reconciliation tracked by Issue #3 before they can pass the strict current retrieval gate.
- `KnowledgeEntry`: **71 records**, all Pending scientific review.
- Newer `HealthClaim`: **37 records**, all draft/awaiting reviewer. `ReviewRequirement`: **48 blocking requirements** (13 required and 35 assignment pending); these are not approvals.
- Agent evaluation records: **29 total**, 18 passed and 11 failed in the inspected snapshot. The failed scenarios included clarification-only routing, medication-advice outcome classification, urgent escalation classification, and evidence-answer consistency. Recheck after PR #37 and current runtime synchronization.
- These are read-only inspection results. No claim, source, review decision, credential, patient, or production record was changed during the 2026-11-30 inspection.

### Release controls

- PR #2 and PR #15 are merged; PR #39, #37, #38, #33, and #16 remain open Draft at the inspected state.
- No Base44 publish/deployment or production-data migration was performed as part of the 2026-11-30 review and PR #39 work.
- Do not merge or deploy based solely on green CI where separate evidence, reviewer, privacy, or runtime prerequisites remain.
- GitHub pushes can affect the connected Base44 Builder. Keep changes on a clearly named branch and open a reviewable pull request.
- A current source tree and locked entity schemas do not prove that all deployed backend functions have the same implementation; validate the supported Base44 runtime explicitly before release.

## 8. Next actions

1. Review PR #39's complete diff and CI runs. Unit tests, ESLint, Vite build, and protected Deno checks passed in GitHub Actions; unrelated repository-wide TypeScript diagnostics remain informational. Confirm the version helper is limited to the intended transitions and complete human review before any merge.
2. Review and merge PR #37 before retargeting PR #38. Validate the live code-owned agent gateway and actual tool traces on the current Base44 runtime; neither PR's CI alone certifies production behavior.
3. Keep Issue #3 open until all seven legacy claims and source provenance are independently checked by qualified humans. Register only real, independently verified reviewer credentials; the live registry is currently empty.
4. Re-run the four-case acceptance suite and investigate the 11 failed evaluation records after the live runtime and evaluation trace gates are synchronized.
5. Keep PR #33 under review until its deterministic problem-solver contract is wired to the actual patient-facing runtime.
6. Keep PR #16 preference-memory and privacy/legal gates OFF until the responsible controller, qualified Jordanian counsel, retention, transfer, consent, age-assurance, and processor reviews are complete.
7. Do not publish or deploy based on source alignment or green CI alone; obtain a current-version runtime validation and human release decision.

## 9. Change log

- 2026-11-30 — PR #2 and PR #15 verified merged; Base44 live schemas inspected (reviewer-credential registry empty); Issue #3 and active Draft PRs refreshed. Identified a claim-version invalidation bug in status-only transitions and opened Draft PR #39 with a typed version-transition helper, regression test, and AGENTS.md invariant. Both PR CI workflows passed on head `dfed1a9ba89146f812a0eb02d892736268daf91c`; repository-wide TypeScript diagnostics remain non-blocking and Vite CI lacks `VITE_BASE44_APP_ID`. No local tests were run, no claims/credentials/patient records were edited, and no Base44 deployment was performed.

- 2026-11-25 — Initial project memory and architecture decision log created on `docs/project-memory`; `CLAUDE.md` updated to read and maintain them. Draft PR #15 opened to `main`. Content is a snapshot based on repository files, GitHub metadata, and the explicitly recorded project review report. No application code or production data was changed.
