# Zabella Global — Problem Solver Contract

The Problem Solver is a deterministic routing contract for the Master Agent. It does not diagnose, prescribe, decide that a scientific claim is true, or replace the server-side governed retrieval function.

## Decision order

```
User question
   ↓
Safety signal?
   ├─ yes → ESCALATE
   └─ no
       ↓
Required context missing?
   ├─ yes → CLARIFY
   └─ no
       ↓
Governed evidence complete?
   ├─ no → INSUFFICIENT_EVIDENCE
   └─ yes → ANSWER
```

## Evidence required for ANSWER

The evidence projection must explicitly satisfy all of the following:
- review status is exactly `approved`, or exactly `conditional` with a trusted confirmation that its recorded conditions are satisfied;
- evidence status is exactly `direct`;
- locator status is exactly `verified`;
- discovery-only is explicitly `false`;
- sufficient-for-complete-claim is explicitly `true`.

The helper accepts the camelCase contract fields and the corresponding snake_case backend fields. Missing values fail closed. A Google Drive discovery result, a pending record, a partial quote, an unverified locator, or an unfulfilled conditional record cannot authorize ANSWER.

## Trusted inputs and integration boundary

- The safety signal and missing-context flags must be computed by the trusted orchestration layer, not copied from user text or accepted as model-authored truth.
- The evidence object must be constructed from a successful `getGovernedKnowledge` result. Do not construct it from a model-generated citation, raw entity read, web result, or Drive discovery result.
- `hasGovernedEvidence` validates the routing contract. It does not replace `getGovernedKnowledge` or its independent source, qualification, audit, and evidence checks.
- This pure helper is not yet wired into the live Base44 agent execution path. The separate runtime integration and current-version live verification remain required before claiming production enforcement.

## Competition value

The contract makes the four distinct outcomes inspectable and testable:
- `ANSWER`: complete eligible evidence and applicable conditions.
- `CLARIFY`: material user context is missing.
- `INSUFFICIENT_EVIDENCE`: reviewed evidence is absent, partial, unverified, discovery-only, or conditionally inapplicable.
- `ESCALATE`: a safety signal requires qualified human or in-person care.

## Human boundary

Scientific approval, printed-page verification, reviewer credentials, clinical judgment, and every action outside the permitted scope remain human/governance responsibilities.

## Test coverage

The unit tests cover:
- empty question → CLARIFY;
- safety signal before clarification or retrieval → ESCALATE;
- required context missing → CLARIFY;
- absent or malformed evidence → INSUFFICIENT_EVIDENCE;
- pending, partial, unverified, or incomplete evidence → INSUFFICIENT_EVIDENCE;
- missing discovery/sufficiency attestations → INSUFFICIENT_EVIDENCE;
- Drive discovery-only material → INSUFFICIENT_EVIDENCE;
- backend snake_case field compatibility;
- conditional evidence blocked until its conditions are explicitly satisfied;
- fully eligible evidence → ANSWER.
