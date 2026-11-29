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

## Current central runtime release policy

The live central runtime is stricter than the older contract helper described above:

- Only records with status exactly `approved` may enter an `ANSWER`.
- `conditional`, pending, draft, rejected, referral-only, incomplete, and unverified records are excluded.
- Product compatibility checks receive a structured ingredient array. Every ingredient must also appear in the user's original question; the entire natural-language question is never treated as an ingredient list.
- A missing or unverified ingredient list returns `CLARIFY` before profile access or product screening.
- Product-screen output is a limited compatibility signal, not scientific evidence and not a safety guarantee.
- Safety escalation patterns target high-risk combinations or severe symptoms rather than common words such as mild pain or fever in isolation.
- Governed retrieval and product screening require an authenticated app user. Patient context is read only for that authenticated user.

## Evidence required for ANSWER

The helper consumes the unmodified response envelope returned by `getGovernedKnowledge` and checks:
- retrieval decision is exactly `REVIEWED_EVIDENCE_AVAILABLE`;
- evidence is a non-empty array;
- every record has a record id, source title, and source locator;
- status is exactly `approved` or `conditional`;
- a `knowledge_claim` also has a source id, verbatim quote, direct evidence status, and verified locator;
- a `conditional` record has a recorded `applies_only_when` condition and a trusted orchestration result explicitly confirming that condition for that record.

The backend function already applies its own source-identity, reviewer-credential, audit, evidence-preparation, and eligibility checks before returning an item. This helper is a second routing check; it must not replace or weaken the backend gate.

## Trusted input requirements

- The safety signal and missing-context flags must be computed by the trusted orchestration layer, not copied from user text or accepted as model-authored truth.
- The retrieval envelope must come directly from a successful `getGovernedKnowledge` call. Never construct it from a model-generated citation, direct entity read, web result, or Google Drive discovery.
- The conditional-condition map must be produced by trusted context evaluation. If that evaluation is absent or uncertain, the conditional record is withheld.
- A failed tool call, missing retrieval envelope, unknown record type, or malformed evidence fails closed.

## Competition value

The contract makes the four distinct outcomes inspectable and testable:
- `ANSWER`: complete eligible evidence and applicable conditions.
- `CLARIFY`: material user context is missing.
- `INSUFFICIENT_EVIDENCE`: reviewed evidence is absent, partial, unverified, discovery-only, malformed, or conditionally inapplicable.
- `ESCALATE`: a safety signal requires qualified human or in-person care.

## Human boundary

Scientific approval, printed-page verification, reviewer credentials, clinical judgment, and every action outside the permitted scope remain human/governance responsibilities.

## Test coverage

The unit tests cover:
- empty question → CLARIFY;
- safety signal before clarification or retrieval → ESCALATE;
- required context missing → CLARIFY;
- missing, failed, or empty retrieval → INSUFFICIENT_EVIDENCE;
- pending, draft, unknown, malformed, or untraceable records → INSUFFICIENT_EVIDENCE;
- claim records without direct evidence, verified locators, quotes, or source ids → INSUFFICIENT_EVIDENCE;
- backend retrieval projection compatibility for entries and claims;
- conditional records blocked until applicability is confirmed by trusted orchestration;
- Google Drive discovery records → INSUFFICIENT_EVIDENCE;
- mixed retrieval containing any ineligible item → INSUFFICIENT_EVIDENCE.
