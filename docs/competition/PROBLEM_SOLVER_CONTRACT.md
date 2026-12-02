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

## Central runtime release policy in this PR branch

The central runtime implemented on this PR branch is stricter than the older contract helper described above. It has not yet been synchronized to or verified on the live Base44 app:

- The retrieval function may return traceable records with status `approved` or `conditional`, but the central Problem Solver release gate currently permits only records whose status is exactly `approved`.
- `conditional`, pending, draft, rejected, referral-only, incomplete, and unverified records are excluded from an `ANSWER` until a trusted record-specific applicability evaluator is implemented and reviewed.
- An entry must resolve to exactly one verified `KnowledgeSource`: prefer the stable `source_id`; legacy entries without it may use one exact, unique source-title match. Missing, unverified, or ambiguous source identity fails closed. No fuzzy matching or automatic migration is performed.
- Product compatibility screening is currently disabled. Requests that ask whether a product fits a routine stop with `CLARIFY` before profile access, product-tool invocation, or governed retrieval.
- The standalone `screenTonightProduct` endpoint requires authentication and returns `UNKNOWN` for every non-empty ingredient list until a source-linked, independently reviewed product-rule registry is implemented and enforced.
- The client-side Tonight's Lab evaluator also returns only `unknown`. It does not infer `GREEN`, `YELLOW`, or `RED` from ingredient-name patterns, allergy keywords, pregnancy patterns, or the absence of a match.
- The agent response validator rejects any `product_screen` payload while governed rules are unavailable. `UNKNOWN` is neither evidence of safety nor evidence of incompatibility; no product suitability recommendation may be based on this paused screen.
- Safety escalation patterns target high-risk combinations or severe symptoms rather than common words such as mild pain or fever in isolation.
- Governed retrieval and personal-context retrieval require an authenticated app user. Personal context is read only for that authenticated user. The disabled product-screen request path exits before reading personal context; the standalone endpoint separately requires authentication and returns `UNKNOWN`.
- For requests that genuinely require personal or temporal context, the central runtime may inspect the authenticated profile inside trusted backend functions, but it returns only a context-availability flag and bounded temporal aggregates to the model; raw profile fields such as allergies, routine ingredients, medications, and pregnancy flags are not copied into the model-facing result. Product-screen requests are stopped before this profile access.
- Medication-advice requests stop before governed retrieval and return the established out-of-scope response.
- The UI accepts a central result only when there is exactly one `runClinicProblemSolver` invocation, its question argument matches the user's actual text extracted from the current message (including structured text/media messages), and no other top-level tool or search event appears in that turn.

## Evidence required for ANSWER

The central backend receives the response envelope returned by `getGovernedKnowledge`, then applies a second, stricter filter before it returns a decision. The frontend parser performs an additional release check. The combined gates require:
- retrieval decision is exactly `REVIEWED_EVIDENCE_AVAILABLE`;
- evidence is a non-empty array;
- every record has a record id, source title, and source locator;
- status is exactly `approved` for a patient-facing `ANSWER`;
- a `knowledge_claim` also has a source id, verbatim quote, direct evidence status, and verified locator;
- a `knowledge_claim` also has a source id, verbatim quote, direct evidence status, and verified locator;
- the source identity must resolve uniquely to a verified source record, and claim approvals must satisfy the independent credentialed multidisciplinary review and evidence-preparation requirements.
- `conditional` records remain withheld. The older contract's conditional-applicability design is not active in the current central runtime.

The backend function already applies its own source-identity, reviewer-credential, audit, evidence-preparation, and eligibility checks before returning an item. This helper is a second routing check; it must not replace or weaken the backend gate.

## Trusted input requirements

- The safety signal and missing-context flags must be computed by the trusted orchestration layer, not copied from user text or accepted as model-authored truth.
- The retrieval envelope must come directly from a successful `getGovernedKnowledge` call. Never construct it from a model-generated citation, direct entity read, web result, or Google Drive discovery.
- The conditional-condition map must be produced by trusted context evaluation. If that evaluation is absent or uncertain, the conditional record is withheld.
- The patient-facing chat and live evaluation path now use the code-owned `runClinicProblemSolverAgent` backend function on the Base44 AI Gateway, not the Base44 managed-agent conversation SDK.
- The code-owned tool loop exposes exactly one model-callable tool: `runClinicProblemSolver`. It stops after that tool call; the model receives only a minimal completion receipt, not retrieved source text or patient profile data. No web-search, Drive-search, or entity tools are registered.
- The code-owned route closes over the authenticated request's original question and language. The tool schema still accepts a candidate ingredient array for compatibility, but the current product-screen release guard stops matching requests before parsing or using that array. Product classification is unavailable until the governed rule registry is active.
- The frontend renders the structured central result through the evidence-bound formatter. Model-authored prose is never displayed as the patient answer.
- The managed-agent config is removed in this PR branch. The live Base44 app still has its earlier managed-agent config until the branch is reviewed and synchronized; this branch change does not itself disable the currently deployed agent.
- Patient chat messages are held only in the current page session and are not persisted as cloud conversation history in this implementation. Persistent history requires a separate privacy, retention, and deletion design.
- A failed tool call, missing retrieval envelope, unknown record type, ambiguous source match, mismatched user-question argument, additional model-invoked tool/search event, or malformed evidence fails closed.
- The frontend formatter renders the user-facing answer from validated evidence fields, source locators, limitations, and the permitted interpretation. It does not display free-form model prose as the factual answer.
- For a `knowledge_claim`, the rendered statement is the recorded `permitted_interpretation`; the broader stored claim wording is not rendered as though it were fully permitted.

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
- user question/tool-argument identity, including structured message content;
- rejection of external search or any additional non-central tool call;
- unique verified source resolution and failure on missing/ambiguous source identity;
- minimization of profile context returned to the orchestration model;
- evidence-bound bilingual response rendering and claim permitted-interpretation limits;
- safety signal before clarification or retrieval → ESCALATE;
- required context missing → CLARIFY;
- missing, failed, or empty retrieval → INSUFFICIENT_EVIDENCE;
- pending, draft, unknown, malformed, or untraceable records → INSUFFICIENT_EVIDENCE;
- claim records without direct evidence, verified locators, quotes, or source ids → INSUFFICIENT_EVIDENCE;
- backend retrieval projection compatibility for entries and claims;
- conditional records blocked until applicability is confirmed by trusted orchestration;
- Google Drive discovery records → INSUFFICIENT_EVIDENCE;
- mixed retrieval containing any ineligible item → INSUFFICIENT_EVIDENCE.
