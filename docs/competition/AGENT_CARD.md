# DermAura by Zabella Global — AI Agent Card

## 1. Defined task

Process a skincare-education request through an authenticated, evidence-governed decision path and return one bounded outcome: `ANSWER`, `CLARIFY`, `INSUFFICIENT_EVIDENCE`, or `ESCALATE`.

The agent is not a medical diagnostic or prescribing system.

## 2. Current runtime identity

- Patient-facing orchestration runtime: `zabella_code_problem_solver`.
- Central deterministic decision function: `runClinicProblemSolver`.
- Authenticated orchestration endpoint: `runClinicProblemSolverAgent`.
- The orchestration model is limited to one permitted backend tool call.
- The model output is not used as the patient-facing scientific answer. The validated central result is returned to the client.

This is one code-owned orchestration agent with bounded backend modules, not ten independent autonomous agents and not the retired `zabella_clinic_advisor` managed-agent runtime.

## 3. Workflow

1. Receive an authenticated user's question and language.
2. Normalize and validate the request.
3. Apply deterministic safety, scope, context, and product-screen availability checks.
4. Call the central backend decision function exactly once through the permitted tool.
5. Retrieve governed knowledge only when the request requires factual evidence and earlier gates allow it.
6. Release only traceable, currently approved KnowledgeClaim evidence that passes source, locator, evidence, credentialed-review, and current-round requirements.
7. Commit an audit trace. If the required audit write fails, an evidence-backed answer is not released.
8. Return the validated decision and fixed safe response or approved evidence to the patient interface.

## 4. Bounded outcomes

- **ANSWER:** eligible approved evidence is present and required audit controls pass.
- **CLARIFY:** necessary user context or verifiable inputs are missing, or product rules are not available.
- **INSUFFICIENT_EVIDENCE:** no eligible approved evidence is available, or governed retrieval fails.
- **ESCALATE:** selected high-priority red-flag patterns are detected, or the request is outside the clinic's medication/diagnosis scope.

Escalation displays guidance to seek appropriate in-person assessment. It does not automatically message or dispatch a clinician. Pattern matching is a limited safeguard, not comprehensive symptom detection.

## 5. Tools and integrations

- DermAura / Zabella Global web application.
- Base44 authenticated backend functions and governed knowledge entities.
- Google Drive read-only source discovery and intake for authorized administrators only.
- Evidence preparation, reviewer workbench, and audit controls.
- Agent Evaluation Lab and competition demonstration surfaces.

Google Drive excerpts are not patient-facing evidence. They must pass the separate source verification and human-review governance process.

## 6. Data and evidence rules

- Patient-facing factual retrieval is restricted to current eligible KnowledgeClaim records.
- A source must have a unique verified identity.
- The claim must have direct evidence and a verified printed locator.
- Current credentialed reviewer decisions must satisfy every required discipline and the current review round.
- Conditional, draft, pending, referral-only, malformed, stale, and untraceable records are excluded.
- KnowledgeEntry records remain excluded from patient release until an equivalent credentialed review ledger exists.
- Drive discovery is never equivalent to scientific approval.

## 7. Current implementation status

### Built / partially built

- Code-owned central orchestration and deterministic decision gateway.
- Four bounded decision outcomes.
- Approved-only governed retrieval and evidence provenance checks.
- Service-role-only audit traces and fail-closed audit requirement.
- Administrator-only Drive discovery boundary.
- Bilingual interface and selected bilingual safety-pattern checks.
- Routine generation post-checks for a limited set of ingredient-pair, allergy, prescription-item, and pregnancy-related patterns.
- Automated unit, lint, build, and governance-check workflows.

### Paused / incomplete

- **Tonight's Lab product compatibility screening:** paused. The source-linked, independently reviewed product-rule registry is not active; the current path returns `UNKNOWN` for product compatibility requests.
- **Credentialed reviewer pathway:** the connected Base44 data snapshot checked on 7 December 2026 contained no ReviewerCredential records. Current patient-facing knowledge availability is therefore not established by this snapshot.
- **Current live evaluation:** no fresh live AgentEvaluationRun records for `zabella_code_problem_solver` were found in the checked Base44 data.
- **Patient Memory:** not active; privacy, consent, retention, isolation, and deletion controls require separate completion and verification.
- **Commercial validation:** pricing, market sizing, acquisition, retention, task costs, and unit economics remain hypotheses until measured.
- **Clinical and regulatory validation:** requires qualified professional review and jurisdiction-specific verification before any broader release.

## 8. Safety and failure behavior

- Missing evidence must not be replaced by model memory or unreviewed Drive material.
- Missing or ambiguous context results in clarification.
- Product-screen unavailability results in `UNKNOWN` / clarification, not a compatibility classification.
- Failed retrieval or failed audit does not release a factual answer.
- Selected high-priority red flags result in a fixed escalation notice, but the rule set is not comprehensive.
- The agent does not diagnose, prescribe, or autonomously make clinical decisions.

## 9. Cost and performance

Cost per task, latency, and production performance must be measured from the current implementation. Do not state unverified historical numbers as current performance metrics.

## 10. Judge-facing links

- Working prototype: https://exuberant-derm-aura-glow.base44.app
- Repository: https://github.com/Zubayda1990/dermaura
- Judge-facing demo route: `/competition-demo`
- Agent evaluation route: `/agent-evaluation-lab`
