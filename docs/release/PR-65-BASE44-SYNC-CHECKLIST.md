# PR #65 — Base44 synchronization and release checklist

**Scope:** authenticated central Problem Solver gateway and governed patient-evidence retrieval  
**GitHub:** `Zubayda1990/dermaura`, draft PR #65  
**Code branch:** `feat/central-problem-solver-rebased-dec03`  
**Reviewed code head:** `43061def5ed64a3ed0e4f41938deefed4fb64c79`  
**Base branch:** `main` at `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`

## Current verified boundary

- PR #65 has passed Application CI and Governance hardening CI on the reviewed code head.
- PR #65 is not merged. The Base44 app has only an active `main` branch; it does not expose a separate branch for this PR.
- Base44 Live still reports revision `dd825c6b0bafd3a95ed280697c945a45b37ebbf9`.
- Therefore no PR #65 function, entity-schema or retired-agent configuration change is assumed to exist in Live.
- This checklist is a release runbook, not authorization to merge, sync, publish or mutate production data.

## Schema differences confirmed against Base44 Live

| Entity | Base44 Live observation | PR #65 change required after authorized merge |
|---|---|---|
| `ProblemSolverTrace` | Entity does not exist in the Live schema registry | Create the entity from `base44/entities/ProblemSolverTrace.jsonc`. Preserve admin-only read; deny direct client create, update and delete. The backend writes trace records through the service-role function only. |
| `ReviewerCredential` | Existing entity lacks consent-provenance fields | Add `registration_consent` (boolean, default false), `registration_consent_at` (date-time), `registration_consent_method` (enum `professional_self_submission` / `admin_attestation`), and `registration_consent_recorded_by_user_id` (string). Make all four fields required as defined in the branch schema. Preserve admin-only read and deny direct client create/update/delete; preserve protected field write rules. |
| `KnowledgeEntry` | Existing entity lacks `source_id` | Add optional `source_id` string as defined in `base44/entities/KnowledgeEntry.jsonc`. Preserve admin-only CRUD. This does not make legacy entries eligible for patient retrieval; the backend deliberately excludes them until a credentialed entry-review workflow exists. |

Existing Live schemas for `KnowledgeClaim`, `ReviewNote`, `ReviewLog`, `KnowledgeSource`, and `EvidencePreparation` were inspected. PR #65 adds no structural fields to these entities. The `KnowledgeClaim.status` description is clarified so it no longer implies that `conditional` claims are released to patients; verify their existing security rules remain unchanged during synchronization.

## Code and configuration synchronization

After PR approval and authorized merge, synchronize the reviewed `main` revision to the Base44 Builder, including:

- `base44/functions/getGovernedKnowledge`
- `base44/functions/record-review-action`
- `base44/functions/runClinicProblemSolver`
- `base44/functions/runClinicProblemSolverAgent`
- `base44/shared/clinicProblemSolverAgent.ts`
- `base44/shared/problemSolverDecision.ts`
- `base44/shared/reviewerCredentialPolicy.ts`
- `base44/agents/zabella_clinic_advisor.jsonc` (retire the legacy managed agent: no tools, no anonymous access, platform memory disabled)
- The three entity-schema changes described above.

Do not separately hand-edit Live security rules from memory. Compare the synchronized schema with the committed JSONC and verify field-level and entity-level RLS after synchronization.

## Post-sync acceptance checks

### Authentication and exposure

- Anonymous invocation of `runClinicProblemSolverAgent`, `runClinicProblemSolver`, and `getGovernedKnowledge` returns an authentication failure and no evidence.
- A signed-in ordinary user can use only the central patient route; no direct entity read or write is granted by this release.
- Direct client create/update/delete attempts against `ReviewerCredential`, `ReviewNote`, `ReviewLog`, and `ProblemSolverTrace` are denied; `ProblemSolverTrace` is service-role-write only.
- Administrative audit access to `ProblemSolverTrace` works; a patient account cannot read another user's profile, logs, reviewer records or audit registry.

### Evidence and decision gates

- A factual question with no currently eligible approved claim returns `INSUFFICIENT_EVIDENCE`; it must not fall back to `KnowledgeEntry`, general model knowledge or web search.
- A conditional claim is excluded by direct calls to `getGovernedKnowledge`, not only by the central agent's downstream filter.
- A legacy `KnowledgeEntry` remains excluded even if its `review_status` says approved.
- A claim with missing source identity, unverified printed locator, missing verbatim quote, non-direct evidence, incomplete credential provenance, missing independent verification source/notes, or a missing required discipline is not released.
- The fixed source-conflict policy response is released only with the exact reason code and committed `ProblemSolverTrace`.
- If `ProblemSolverTrace` cannot be written, an ANSWER is withheld.
- Product classifications remain unavailable; the system must not restore GREEN/YELLOW/RED claims.
- Medication recommendations and urgent/concerning symptom requests follow the existing `ESCALATE` path.

### Reviewer workflow

- A professional can submit only for their own authenticated account. Admin attestation for another professional records explicit consent provenance.
- A credential remains pending until an administrator other than both the reviewer and registrar verifies it against an actual issuing registry/issuer and records what was checked.
- Only a credential satisfying the shared `reviewerCredentialPolicy` can support a reviewer queue or formal decision.
- A claim requiring multiple disciplines cannot be approved by one person using multiple accounts or by one credential assigned to several roles.
- Reopen starts a new review round; prior decisions do not count in the new round.
- No test may fabricate a real professional identity, licence, consent, source or review decision.

### Evaluation integrity

- The Competition Command Center and Evaluation Lab count only `run_mode: live` records with `agent_name: zabella_code_problem_solver`.
- Existing records for `zabella_clinic_advisor` remain historical and must not count as current-agent PASS results.
- A PASS requires the expected decision and verified tool trace; saved prose alone is not evidence of a backend execution.

## Safe test-data policy

- Use a dedicated non-production Base44 test environment and synthetic user/profile records for positive-path integration tests.
- Synthetic reviewer credentials must be visibly marked as test fixtures and must never be inserted into production or represented as real professional qualifications.
- In production Live, do not create reviewer credentials or decisions merely to make EVAL-001 pass. Current observed Live state has zero reviewer credentials; the secure expected behavior is to withhold scientific answers until genuine professional verification and current-round approval are completed.
- Negative-path checks can be performed without inventing patient or reviewer data.

## Release exit criteria

Do not mark the clinic production-ready until all are true:

- [ ] PR #65 has independent human review and explicit merge approval.
- [ ] The exact merged `main` SHA is recorded.
- [ ] All three schema differences are synchronized and their RLS is re-verified.
- [ ] All four backend functions and shared policy files are synchronized.
- [ ] The retired managed-agent configuration is confirmed inactive.
- [ ] Live revision matches the approved merged release.
- [ ] Authenticated synthetic acceptance checks pass in a non-production environment.
- [ ] Live scorecards show only new code-owned agent runs; legacy history remains separated.
- [ ] No patient data or scientific review status was altered by the release operation.

**Do not equate green CI with a synchronized, approved or production-ready clinic.**
