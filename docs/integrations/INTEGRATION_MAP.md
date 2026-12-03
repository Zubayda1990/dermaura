# Zabella Global — Unified Integration Map

**Audit date:** 2026-12-03  
**Repository:** `Zubayda1990/dermaura`  
**Base44 app:** `DermAura` (`6a4d6b6799f917a5e0c8e6ac`)  
**Audited baseline:** `main` at `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`

## 1. Purpose and authority

This document is the integration map for the Zabella Global digital clinic. It connects the repository, Base44 runtime, Google Drive source-discovery lane, Google Sheets contact lane, agent execution path, evidence governance, and release controls.

It is an operational map, not a certification that every feature is deployed or every external transaction has been exercised. The repository's `AGENTS.md` remains the engineering and safety authority. `PROJECT_MEMORY.md` is the dated handoff. No patient information, credentials, tokens, or private account identifiers belong here.

## 2. System topology

```text
GitHub: Zubayda1990/dermaura (main)
             |
             | active Base44 source-repository connection
             | push enabled; webhook active
             v
Base44 Builder / DermAura
  |-- patient-facing clinic application
  |-- authenticated backend functions
  |-- code-owned agent/runtime work (feature branch; not yet released)
  |-- governed knowledge retrieval boundary
  |
  |-- Google Drive connector (read-only)
  |      `-- admin-only source discovery and evidence preparation
  |             `-- human source/page verification and review
  |                    `-- governed knowledge approval workflow
  |
  `-- Google Sheets connector (write scope)
         `-- contact inquiry capture

ChatGPT GitHub connector: separate repository-development connection.
Base44 GitHub API connector: separate optional in-app API connector.
```

## 3. Verified connection state

| Connection | Observed state | Scope and limitation |
|---|---|---|
| Base44 source repository ↔ GitHub | Connected, active; push permission and webhook active | Repository sync integration. This is distinct from the optional GitHub API connector. |
| Google Drive ↔ Base44 | Connected, active | Read-only Drive scope. Used for admin-only discovery and evidence preparation, not direct patient-facing retrieval. |
| Google Sheets ↔ Base44 | Connected, active | Spreadsheet write scope. The contact inquiry function can create/append inquiry rows. |
| ChatGPT ↔ GitHub | Connected | Development/repository access; separate from Base44's source connection. |
| Base44 optional GitHub API connector | Not connected | Not required for GitHub source-repository sync. Only needed if app backend features must call GitHub APIs. |
| Base44 Workflows entitlement | Unavailable on the audited app plan | Do not design required scheduled workflows around an entitlement that is not enabled. |

**Verification boundary:** connector status and source-code integration paths were inspected. A fresh live Drive search and a real Google Sheets write were not executed during this audit. Therefore, connection status is verified; end-to-end transaction success is not claimed.

## 4. Google Drive evidence lane

Relevant implementation:

- `base44/functions/searchDriveKnowledge/entry.ts`
- `base44/functions/prepareDriveEvidence/entry.ts`
- `src/components/sources/DriveSourceIntake.jsx`
- `base44/agents/zabella_clinic_advisor.jsonc`

Required control flow:

1. An authorized administrator discovers source files through the read-only Drive connector.
2. Search results are marked discovery-only and not reviewed.
3. Evidence preparation creates a review candidate; it does not approve a claim or change a decision.
4. The source identity, exact passage, and printed page locator must be checked by a qualified human reviewer.
5. Only the governed approval process can make eligible evidence available through `getGovernedKnowledge`.

**Hard boundary:** Drive search is not patient knowledge retrieval. A Drive result, extracted PDF passage, filename, or AI summary must never become patient-facing evidence merely because it was found.

## 5. Google Sheets contact lane

Relevant implementation:

- `base44/functions/saveContactInquiry/entry.ts`
- `base44/connectors/googlesheets.jsonc`

The function obtains the connected Sheets account, creates the contact-inquiries spreadsheet when no ID is configured, initializes headers, and appends inquiry rows. This is a write path. Do not run production write tests with real user information without explicit authorization. Use synthetic test data in an approved non-production context.

## 6. Patient-facing knowledge and agent boundaries

- `getGovernedKnowledge` is the patient-facing factual evidence boundary.
- The Drive discovery/preparation functions are administrator-only and do not replace governed retrieval.
- Factual answers require eligible, source-traceable, reviewed evidence and the required audit/reviewer state.
- Missing, ambiguous, incomplete, stale, or unverified evidence must remain unavailable or escalate; it must not be filled with invented citations or model-generated interpretations.
- The replacement code-owned agent gateway is in draft PR #65 (`feat/central-problem-solver-rebased-dec03`); it is not merged or published. PR #38 remains an older, diverged draft and must not be merged as-is.
- Product compatibility must remain fail-closed until a versioned, source-linked, independently reviewed product-rule registry and runtime checks exist. `UNKNOWN` does not mean safe or unsafe.
- Consent-gated preference memory in PR #16 remains disabled while its feature, consent, retention, and data-transfer gates are unresolved.

## 7. Historical GitHub pull-request integration inventory

The table below is retained as a historical snapshot from an earlier audit. It is superseded by Section 8, which records the 2026-12-03 baseline and the current replacement gateway PR #65. Do not use the old PR counts, branch-distance figures, or workflow observations below as current status. The current GitHub `main` baseline is `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`.

| PR | Scope | Branch relationship | Current CI observation | Integration action |
|---|---|---|---|---|
| #46 | Dependency/security remediation and Router v7 | 25 ahead, 4 behind main | Four current runs are `action_required`; no jobs returned | Blocked pending review of the exact workflow/check details, fresh reruns, full/production audit, and human review. |
| #39 | Claim snapshot-version semantics | 8 ahead, 4 behind main | Current Application CI and Governance runs succeeded on its head | Refresh onto current main, review protected handler changes, then integrate before finalizing #41. |
| #37 | Real tool-trace evaluation gates | 27 ahead, 5 behind main | Current two CI workflows succeeded on its head | Refresh after main prerequisites; keep as the base of #38. |
| #38 | Code-owned central agent/runtime | Stacked on #37; 105 ahead, 5 behind main | Current two runs are `action_required`; jobs were unavailable for inspection | Blocked until the workflow/check requirements are understood and exact-head validation is green. Still Draft. |
| #41 | Bilingual permitted interpretations | 102 ahead, 5 behind main; diverged from current #38 base | Current two CI workflows succeeded on its own head | Do not merge as-is. Reconcile after #39 and final #38 head; re-run CI. |
| #51 | Fail-closed product screening | 6 ahead, 4 behind main | Current CI workflows succeeded on its head | Same safety behavior is represented in #38. Keep one canonical implementation; reconcile rather than merging duplicate copies. |
| #44 | Dependency advisory audit workflow | 5 ahead, 4 behind main | Current three runs are `action_required` | Blocked until exact workflow/check details are reviewed; reconcile with #46 so the audit workflow and lockfile changes occur once. Still Draft. |
| #43 | Master-agent operating specification | 1 ahead, 4 behind main | Current Governance workflow succeeded | Documentation-only; refresh all status statements against current code. Still Draft. |
| #33 | Problem Solver decision boundary | 15 ahead, 5 behind main | Current Governance workflow succeeded | Compare and selectively consolidate with #38; do not maintain competing patient-facing orchestration paths. Not wired live per its PR description. |
| #31 | AI architecture reference page | 3 ahead, 15 behind main | Current Governance workflow succeeded | Stale; refresh against the current app and competition workflow before review. Still Draft. |
| #5 | MFA checked-JavaScript types | 17 ahead, 47 behind main | Historical MFA validation succeeded | Stale; rebase and rerun before considering integration. |
| #6 | Shared UI/contact form types | 28 ahead, 47 behind main; stacked on #5 | Historical type-check workflow succeeded | Keep stacked after #5; rebase the stack and rerun. |
| #16 | Consent-gated preference memory | 54 ahead, 45 behind main | Its current recorded Preference Memory Validation failed | Blocked. Rebase, resolve exact static-check failures, and complete privacy/consent/retention/data-transfer reviews before enabling any feature gate. |
| #57 | Current unified integration map and project-memory refresh | Documentation-only branch based on current main | Governance CI pending on exact head | Review this documentation-only refresh; no application code, schema, or production data changes. |

### Cross-PR dependencies and overlap

- **Review governance:** #39 is the canonical snapshot-version fix. #38 mirrors related semantics, and #41 changes the same review handler/policy and must be reconciled after #39 and the final #38 base are fixed.
- **Agent runtime:** #37 is the evaluation-gate base for #38. The runtime branch must not be treated as live until the stack is integrated, Base44 synchronization is authorized, and authenticated runtime tests pass.
- **Product screening:** #51 and #38 contain overlapping fail-closed behavior. Keep one canonical implementation; never restore heuristic GREEN/YELLOW/RED outcomes without governed product rules.
- **Security dependencies:** #44 and #46 both touch dependency manifests/lockfiles or audit workflows. Reconcile once, retain the narrow documented override only while upstream dependency metadata requires it, and verify the final lockfile with clean installs and full/production audits.
- **Problem Solver:** #33 is a separate decision-boundary implementation; compare and consolidate with #38 rather than maintaining two competing patient-facing orchestration paths.
- **UI types:** #5 and #6 form a separate stack. Rebase as a stack; do not mix these changes into the clinical runtime integration.
- **Documentation:** #31 and #43 are reference docs, not evidence that described modules are already live.

### Completed integration changes now in main

- **PR #55** — merged at `015b57a7c4ea9e9bf40cf60840d50296eebd70eb`. It separates the bilingual contact-page description from the contact-form message label and adds a duplicate-translation-key regression test. Both Governance and Application CI passed on the exact PR head.
- **PR #56** — merged at `6b5f830dbe2540a831934b969201fada4fc47cb8`. It sends only the no-reviewed-evidence empty state to Home with English/Arabic labels, while preserving the no-input path to `/conditions`. Governance tests, lint, build, and protected Deno checks passed on the exact PR head.
- **PRs #52 and #54** — closed as superseded; neither should be merged.

## 8. Evidence from CI and what it does not prove

Successful CI on a PR head supports only the checks actually run on that commit. It does not, by itself, prove:

- that the PR is merged into `main`;
- that the commit has synchronized to the active Base44 app;
- that authenticated Base44 backend functions execute correctly in the deployed runtime;
- that a Drive or Sheets transaction has succeeded end-to-end;
- that any knowledge claim or evidence source has been scientifically approved;
- that historical evaluations certify the current runtime.

On the audited date, key PRs #46, #38, and #44 had current runs in `action_required`, and #16 had a failing validation run. Repository-wide TypeScript diagnostics are not globally clean simply because Vite build or selected checks pass.

## 9. Safe integration and release sequence

1. Refresh each candidate branch against the current `main` and inspect its full diff before further writes.
2. Resolve PR #46's `action_required` checks. The exact job details were not available in the audit, so do not guess the reason; review them in GitHub, rerun all four workflows on the exact head, inspect full and production dependency audit reports, and obtain human review.
3. Refresh and review PR #39; integrate its claim snapshot-version invariant before touching the overlapping PR #41 review-governance work.
4. Refresh PR #37 onto the post-merge main baseline and rerun both live-evaluation workflows on the exact head.
5. Revalidate PR #38 on top of the final PR #37 head. Resolve its `action_required` checks, and verify one canonical fail-closed product path plus all four deterministic Problem Solver outcomes.
6. Reconcile PR #41 on the final PR #38 + #39 base; verify English/Arabic no-fallback behavior, snapshot invalidation, review-ledger equality, and all approval gates.
7. Reconcile PR #44 with #46 so the dependency audit workflow and lockfile remediation are integrated once, not twice.
8. Reconcile PR #51 with #38 without duplicating product-screen logic. Keep UNKNOWN as a non-classification until governed product rules exist.
9. Review PR #33 for selective porting into #38. Refresh PR #43 and #31 documentation against current code and live feature availability.
10. Rebase PR #5 then PR #6 as their own UI/type stack; rerun both. Keep PR #16 blocked until current-base CI is green and independent privacy, consent, retention, and data-transfer reviews are complete.
11. Only after GitHub integration and human approval, verify Base44 source synchronization and run authenticated runtime checks for patient access, governed retrieval, agent traces, and admin-only Drive paths; inspect function logs.
12. Publish/deploy only after a separate explicit release decision and successful post-sync verification.

## 10. Explicit non-actions and release gates

PR #55 and PR #56 are already merged to main at `015b57a7c4ea9e9bf40cf60840d50296eebd70eb` and `6b5f830dbe2540a831934b969201fada4fc47cb8`, respectively. This PR #57 is a documentation-only refresh. No branch was force-pushed, no Base44 publish/deploy was performed, and no patient, knowledge, reviewer, or contact record was created or modified.

Do not:
- merge all open PRs in one batch;
- treat GitHub connection as proof of app release;
- let Drive discovery bypass scientific review;
- expose draft/pending claims or reviewer-only notes to patients;
- test contact writes using real patient information;
- enable preference memory while privacy gates remain closed;
- claim the agent is production-ready based only on a repository build.

**Definition of done:** one canonical patient-facing runtime; one governed patient-evidence retrieval boundary; one reviewed product-rule path (or explicit UNKNOWN/paused behavior); no duplicated or divergent review-version semantics; all required CI on exact integrated commits; human review recorded; Base44 authenticated runtime verification completed; integration map and project memory updated with the final commit IDs.

## 8. Central agent gateway — 2026-12-03 handoff

The latest implementation work is isolated in draft PR #65, created from the verified `main` baseline `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`.

The proposed runtime is:

```text
Authenticated patient request
        |
        v
runClinicProblemSolverAgent (AI Gateway orchestration)
        |
        | exactly one permitted tool call
        v
runClinicProblemSolver (deterministic policy gateway)
        |-- safety / clarification / medication boundary
        |-- source-conflict policy explanation (audited, no science retrieval)
        |-- authenticated getAgentContext, only when necessary
        |-- authenticated getGovernedKnowledge, only for evidence questions
        |-- append ProblemSolverTrace; audit must commit before ANSWER
        v
Validated decision returned to Assistant UI
        |
        `-- client release gate and deterministic formatter
```

Controls implemented on PR #65:
- The AI model cannot author the patient-facing answer, call general search, search Drive, or read entity data directly.
- Scientific `ANSWER` requires approved, traceable evidence and a committed audit.
- The only no-evidence `ANSWER` exception is a fixed source-conflict governance explanation. It has a distinct reason code, requires a committed audit, and must contain no evidence records.
- Product compatibility remains fail-closed. The central route returns `CLARIFY`; it does not call the legacy product screen or infer GREEN/YELLOW/RED.
- The former managed-agent configuration is retired on the branch, tool access is removed, and anonymous access is disabled.
- Patient chat turns are held in UI session state rather than managed-agent conversation storage.
- Live evaluation cases require central runtime traces and the expected internal tool outcomes.

**Release boundary:** PR #65 is draft and unmerged. None of its branch configuration or code is confirmed on the live Base44 app. The current Base44 revision has not been verified or published as part of this work. Do not treat the code-owned gateway as live until the PR is reviewed, merged, and explicitly synchronized/published to Base44, followed by an authenticated end-to-end test.

PR #38 is the stale/diverged predecessor. Its branch includes pre-#59 product-screen assumptions and must remain unmerged; use PR #65 as the replacement review surface.
