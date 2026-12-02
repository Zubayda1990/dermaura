# Zabella Global — Unified Integration Map

**Audit date:** 2026-12-03  
**Repository:** `Zubayda1990/dermaura`  
**Base44 app:** `DermAura` (`6a4d6b6799f917a5e0c8e6ac`)  
**Audited baseline:** `main` at `e642b2a1d78cdcecb001f4ede870e7a226770e68`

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
- The code-owned agent gateway proposed in PR #38 is not confirmed as released to Base44 main.
- Product compatibility must remain fail-closed until a versioned, source-linked, independently reviewed product-rule registry and runtime checks exist. `UNKNOWN` does not mean safe or unsafe.
- Consent-gated preference memory in PR #16 remains disabled while its feature, consent, retention, and data-transfer gates are unresolved.

## 7. GitHub pull-request integration inventory

The initial audit found 14 open PRs. Follow-up PRs #53, #54, and #56 bring the current count to 17 after PR #55 was merged into main. PRs #52 and #54 are superseded predecessors of #56 and should not be integrated separately. “CI” refers to workflow runs fetched for the exact currently observed PR head SHA, not an earlier commit mentioned in a PR description.

| PR | Scope | Branch relationship | Current CI observation | Integration action |
|---|---|---|---|---|
| #46 | Dependency/security remediation and Router v7 | 25 ahead, 2 behind main | Four current runs are `action_required`; no jobs returned | Human review; resolve workflow approval/action requirement; rerun and inspect full/production audit before merge. |
| #39 | Claim snapshot-version semantics | 8 ahead, 2 behind main | Current Application CI and Governance runs succeeded | Refresh against latest main, review protected handler changes, then integrate before finalizing #41. |
| #37 | Real tool-trace evaluation gates | 27 ahead, 3 behind main | Current two CI workflows succeeded | Refresh after main prerequisites; keep as the base of #38. |
| #38 | Code-owned central agent/runtime | Stacked on #37; 76 ahead, 0 behind its base | Current two runs are `action_required`; no jobs returned | Resolve workflow approval/action requirement, validate exact combined head, then reconcile #39 and #41. Still Draft. |
| #41 | Bilingual permitted interpretations | Diverged from current #38 base: 37 ahead, 38 behind | Current two CI workflows succeeded on its own head | Do not merge as-is. Rebase/reconcile after #39 and final #38 head; re-run CI. |
| #51 | Fail-closed product screening | 6 ahead, 2 behind main | Current CI workflows succeeded | Same safety behavior is also represented in #38. Port/reconcile once; do not merge overlapping copies blindly. |
| #52 | Exit the no-reviewed-evidence assessment loop (predecessor) | 2 ahead, 2 behind original main base | Historical Governance workflow succeeded | Superseded by current-main PR #56. Do not merge #52 separately; close it after #56 is accepted. It does not enable clinical recommendations. |
| #53 | Unified integration map and project-memory update | Documentation branch based on the audited main snapshot | Updated Governance workflow succeeded on exact refreshed head | Documentation-only source of truth for connector topology, PR dependencies, and release controls. |
| #54 | Exit the no-reviewed-evidence navigation loop (stale replacement) | Based on main before PR #55 | Governance passed on its head before main advanced; now not mergeable against latest main | Superseded by #56. Do not merge this stale branch. |
| #55 | Remove duplicate contact translation keys | Merged into main at `015b57a7c4ea9e9bf40cf60840d50296eebd70eb` | Governance and Application CI both succeeded on exact head | Completed. Separates contact description from the message-field label in both locales and adds an AST regression test. |
| #56 | Exit the no-reviewed-evidence navigation loop (current-main port) | Based on main after PR #55 | Governance workflow in progress at last refresh | Current replacement for #52/#54. Preserves the no-input assessment route and keeps the evidence gate closed. Wait for exact-head CI before merge. |
| #44 | Dependency advisory audit workflow | 5 ahead, 2 behind main | Current three runs are `action_required` | Reconcile workflow and lockfile overlap with #46; avoid duplicate/conflicting audit workflows. Still Draft. |
| #43 | Master-agent operating specification | 1 ahead, 2 behind main | Current Governance workflow succeeded | Documentation-only; refresh and check all status statements before review. Still Draft. |
| #33 | Problem Solver decision boundary | 15 ahead, 3 behind main | Current Governance workflow succeeded | Compare with central runtime in #38; decide whether to port required tests/contracts or close as superseded. Not wired live per its PR description. |
| #31 | AI architecture reference page | 3 ahead, 13 behind main | Current Governance workflow succeeded | Stale; refresh content against current app and competition workflow before review. Still Draft. |
| #5 | MFA checked-JavaScript types | 17 ahead, 45 behind main | Current MFA validation succeeded | Stale stack; rebase and rerun before considering integration. |
| #6 | Shared UI/contact form types | 11 ahead, 0 behind PR #5 base | Current type-check workflow succeeded | Keep stacked after #5; integrate separately from clinical runtime changes. |
| #16 | Consent-gated preference memory | 54 ahead, 43 behind main | Current Preference Memory Validation failed | Blocked. Rebase, fix failing CI, and complete privacy/consent/retention/data-transfer reviews before enabling any feature gate. |

### Cross-PR dependencies and overlap

- **Review governance:** #39 is the canonical snapshot-version fix. #38 mirrors related semantics, and #41 changes the same review handler/policy and must be reconciled after #39 and the final #38 base are fixed.
- **Agent runtime:** #37 is the evaluation-gate base for #38. The runtime branch must not be treated as live until the stack is integrated, Base44 synchronization is authorized, and authenticated runtime tests pass.
- **Product screening:** #51 and #38 contain overlapping fail-closed behavior. Keep one canonical implementation; never restore heuristic GREEN/YELLOW/RED outcomes without governed product rules.
- **Security dependencies:** #44 and #46 both touch dependency manifests/lockfiles or audit workflows. Reconcile once, retain the narrow documented override only while upstream dependency metadata requires it, and verify the final lockfile with clean installs and full/production audits.
- **Problem Solver:** #33 is a separate decision-boundary implementation; compare and consolidate with #38 rather than maintaining two competing patient-facing orchestration paths.
- **UI types:** #5 and #6 form a separate stack. Rebase as a stack; do not mix these changes into the clinical runtime integration.
- **Documentation:** #31 and #43 are reference docs, not evidence that described modules are already live.

## 8. Evidence from CI and what it does not prove

Successful CI on a PR head supports only the checks actually run on that commit. It does not, by itself, prove:

- that the PR is merged into `main`;
- that the commit has synchronized to the active Base44 app;
- that authenticated Base44 backend functions execute correctly in the deployed runtime;
- that a Drive or Sheets transaction has succeeded end-to-end;
- that any knowledge claim or evidence source has been scientifically approved;
- that historical evaluations certify the current runtime.

On the audited date, key PRs #46 and #38 had current runs in `action_required`, and #16 had a failing validation run. Repository-wide TypeScript diagnostics are not globally clean simply because Vite build or selected checks pass.

## 9. Safe integration and release sequence

1. Refresh every candidate branch against the current `main` commit and inspect its full diff.
2. Resolve #46 security workflow approval/action requirements. Re-run all four workflows on the exact head and inspect the dependency audit; obtain human review.
3. Refresh and review #39. Integrate its snapshot-version invariant before the overlapping #41 work is finalized.
4. PR #55 is merged. Integrate #56 only after its exact-head CI remains green; then close superseded PRs #52 and #54 rather than merging their copies. This UX change does not enable clinical recommendations.
5. Rebase #37 onto the final main baseline and rerun both evaluation workflows.
6. Revalidate #38 on top of #37, resolving its `action_required` workflows. Verify the product fail-closed path is represented once and that the current central gateway preserves the four deterministic outcomes.
7. Reconcile #41 on the final #38 + #39 base; verify English/Arabic no-fallback behavior, snapshot invalidation, review ledger equality, and final approval gates.
8. Reconcile #44 with #46; integrate the security audit policy once.
9. Review #33 for selective porting into #38. Refresh #43 and #31 documentation against actual current features.
10. Rebase #5 then #6 as their own UI/type stack. Keep #16 blocked until its failing CI and independent privacy approvals are resolved.
11. Only after GitHub integration and human approvals: authorize Base44 synchronization, run authenticated runtime checks for patient access, governed retrieval, agent traces, and admin-only Drive paths, then inspect function logs.
12. Publish/deploy only after a separate explicit release decision and successful post-sync verification.

## 10. Explicit non-actions and release gates

PR #55 was merged to main at `015b57a7c4ea9e9bf40cf60840d50296eebd70eb`. This documentation PR itself does not merge application code. No branch was force-pushed, no Base44 publish/deploy was performed, and no patient, knowledge, reviewer, or contact record was created or modified.

Do not:
- merge all open PRs in one batch;
- treat GitHub connection as proof of app release;
- let Drive discovery bypass scientific review;
- expose draft/pending claims or reviewer-only notes to patients;
- test contact writes using real patient information;
- enable preference memory while privacy gates remain closed;
- claim the agent is production-ready based only on a repository build.

**Definition of done:** one canonical patient-facing runtime; one governed patient-evidence retrieval boundary; one reviewed product-rule path (or explicit UNKNOWN/paused behavior); no duplicated or divergent review-version semantics; all required CI on exact integrated commits; human review recorded; Base44 authenticated runtime verification completed; integration map and project memory updated with the final commit IDs.
