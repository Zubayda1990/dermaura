# Zabella Global — AI Agent Card

## 1. Defined task
Process one skincare-education question through a controlled decision workflow and return one bounded outcome: `ANSWER`, `CLARIFY`, `INSUFFICIENT_EVIDENCE`, or `ESCALATE`.

## 2. Current agent identity
- Current runtime: `zabella_code_problem_solver`.
- Runtime type: authenticated, code-owned AI Gateway orchestration agent.
- Retired identity: `zabella_clinic_advisor` is a legacy managed-agent identity and is not the current patient-facing runtime.
- The product uses one constrained orchestration agent and a deterministic backend decision gateway; it is not ten autonomous agents.

## 3. Trigger and inputs
An authenticated user submits a question through `/assistant`. The request contains the original question and language. The backend reads the authenticated user's own profile/context only when the decision rules require it.

## 4. Actual execution workflow
1. The authenticated request reaches `runClinicProblemSolverAgent`.
2. The AI Gateway model is used only as an orchestration layer. It has one permitted tool, `runClinicProblemSolver`, and must call it exactly once.
3. The deterministic `runClinicProblemSolver` gateway checks safety, scope, and required context before any governed retrieval.
4. Factual questions may call `getGovernedKnowledge`, which releases only eligible, currently approved `KnowledgeClaim` records with current credentialed multidisciplinary decisions, direct evidence, verified printed locators, and required audit provenance.
5. The central gateway commits a `ProblemSolverTrace` before releasing an evidence-backed `ANSWER`.
6. A deterministic response formatter builds the patient-facing answer from the validated backend result. Model-generated prose is not the scientific answer shown to the patient.

The orchestration model cannot use web search, Google Drive search, direct entity access, or additional tools in the patient-facing path.

## 5. Outcomes
- `ANSWER`: only for traceable, eligible, currently approved evidence, or the narrow fixed audited explanation of the clinic's own source-conflict policy.
- `CLARIFY`: required context is missing or a feature is unavailable.
- `INSUFFICIENT_EVIDENCE`: eligible reviewed evidence is unavailable or retrieval/audit verification fails.
- `ESCALATE`: selected high-priority safety signals, medication requests, or requests outside the educational scope require human/professional assessment.

## 6. Tools and integrations
- `runClinicProblemSolverAgent`: authenticated orchestration endpoint.
- `runClinicProblemSolver`: the single permitted central decision gateway.
- `getGovernedKnowledge`: patient-facing evidence retrieval boundary.
- `getAgentContext`: authenticated access to the current user's own context when required.
- Google Drive: restricted, read-only, admin-only source discovery/intake. Drive results are not automatically approved evidence and are not exposed in patient chat.
- Agent Evaluation Lab and the sanitized judge-proof projection.

## 7. Data and evidence boundaries
- Only approved, traceable `KnowledgeClaim` records that pass the full current reviewer/evidence policy can support a scientific answer.
- Legacy `KnowledgeEntry` records are excluded from patient-facing scientific answers, even if an old status field says approved.
- Draft, pending, conditional, referral-only, unverified, incomplete, or unaudited records are withheld.
- Google Drive is a source-discovery/intake channel only; it does not bypass human review.
- Patient Memory is not active.

## 8. Human oversight and safety
- Source identity, printed-page verification, reviewer credential verification, and required multidisciplinary claim decisions are human-governed.
- The agent does not diagnose, prescribe, recommend medication changes, or replace qualified clinical judgment.
- Selected high-priority safety patterns trigger fixed in-person assessment guidance. Pattern matching is not comprehensive and is not a diagnosis.
- An escalation notice does not automatically contact, book, or dispatch a clinician.

## 9. Current feature limitations
- Tonight's Lab product-compatibility screening is paused and returns `UNKNOWN` until a source-linked, independently reviewed rule registry is active.
- Patient Memory is inactive pending consent, isolation, retention, and deletion controls.
- Live evaluation history is accepted as current-agent proof only when both `agent_name` equals `zabella_code_problem_solver` and `run_mode` equals `live`.
- Historical runs from the retired managed agent are not evidence that the current runtime passed.
- The current live acceptance batch covers repeatable policy-answer, clarification, and urgent-escalation paths. The retrieval-outage case is separately tested as a failure-mode contract; it is not presented as a live pass unless an actual current-agent live run exists.

## 10. Commercial and performance claims
Cost per task, willingness to pay, market size, clinical outcomes, and product-market fit remain unmeasured or unvalidated. Do not present estimates as tested results.

## 11. Links
- Working prototype: https://exuberant-derm-aura-glow.base44.app
- Repository: https://github.com/Zubayda1990/dermaura
- Judge-facing demo: `/competition-demo`
- Agent evaluation lab: `/agent-evaluation-lab`
