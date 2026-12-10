# Zabella code-owned agent runtime — migration contract

**Source inspected:** `src/lib/agentLiveRun.js`, `base44/functions/runClinicProblemSolverAgent/entry.ts`, `base44/functions/runClinicProblemSolver/entry.ts`, `base44/shared/clinicProblemSolverAgent.ts`, `base44/shared/problemSolverDecision.ts`, `base44/functions/getAgentContext/entry.ts`, and `base44/functions/getGovernedKnowledge/{entry,eligibility}.ts`.

**Migration status:** documented contract only. The active runtime remains Base44. No Firebase Function, Gemini/Vertex endpoint, production token, or data collection has been deployed by this document.

## Current request path

1. The browser calls `runClinicProblemSolverAgent` through `src/lib/agentLiveRun.js` and requires the response marker `agent_runtime === "code_owned_ai_gateway"` plus `isCentralProblemSolverResult(result)` before rendering the answer.
2. `runClinicProblemSolverAgent` authenticates the Base44 caller and normalizes the original question (1–2500 characters) and language. It creates a Base44 AI Gateway connection and an OpenAI-compatible `ToolLoopAgent` model.
3. The model has exactly one permitted tool: `runClinicProblemSolver`. The tool closes over the original authenticated request's question and language. Ingredient names may be passed only when explicitly present in the user's original message. The agent is stopped after the tool call and may not narrate, diagnose, prescribe, search the web/Drive, or query entities.
4. The tool invokes the deterministic `runClinicProblemSolver` endpoint exactly once. The orchestration endpoint validates the central result and returns that result; `model_output_used_for_patient_answer` is false. The model is not the source of patient-facing wording.
5. The browser formats the validated central result with `formatClinicProblemSolverReply`.

## Central decision gateway

`runClinicProblemSolver` is the code-owned policy boundary. Preserve this order and its fail-closed decisions when porting:

- Authenticate the caller before processing.
- Normalize question and language, create a trace ID, and evaluate early local safety/out-of-scope gates before reading personal context or retrieving evidence.
- Urgent-safety signals, missing product-choice context, and medication advice out of scope return a safe decision and an audit trace without scientific retrieval.
- Product-screening requests currently stop with `PRODUCT_SCREEN_RULES_UNAVAILABLE`; do not enable product classifications until a separately reviewed rule set exists.
- The narrow source-conflict-policy explanation is a fixed policy statement, not a scientific skincare answer. It is released only when its audit write succeeds.
- Only personal/temporal requests call `getAgentContext`. Missing user context causes a clarification response; temporal analysis without a reviewable pattern also stops.
- Factual skincare questions call `getGovernedKnowledge`. Retrieval failure becomes `INSUFFICIENT_EVIDENCE`; it must never fall back to unreviewed records or a full-corpus search.
- `chooseProblemSolverDecision` and `safeProblemSolverReply` remain deterministic policy code. Conditional knowledge remains excluded while a trusted record-specific applicability evaluator is absent.
- An audit write to `ProblemSolverTrace` is a release gate for `ANSWER`. If the audit write fails, the evidence and answer are withheld.

## Patient-context boundary

`getAgentContext` derives the user from the authenticated Base44 request and filters `SkinProfile`, `SkinFactorLog`, and `SymptomLog` by that authenticated user's ID. It reads the user's most recent profile and a bounded set of recent logs. It returns a structured summary of skin type, concerns, allergies, medication-context presence, pregnancy/breastfeeding flag, routine ingredient names, and a bounded temporal summary.

The central gateway minimizes the context with `buildSafeContextSummary` before returning orchestration metadata. Preserve the owner filter and minimization. Never accept a UID from the browser as authority; never let the model access the profile/log collections directly. Temporal output is marked `association_only`, not diagnosis or causality.

## Governed-knowledge boundary

`getGovernedKnowledge` loads source, claim, review-note, credential, and legacy-entry records through a server-side service role, then applies shared eligibility and lexical ranking. Patient-facing claims must be exact-`approved`, traceable to an internally verified stable source ID, have a verified locator and verbatim evidence quote, and pass current-round credentialed multidisciplinary decision and evidence-attestation checks. Referral-only and conditional claims remain excluded. Results are capped at 40.

Legacy `KnowledgeEntry` has no formal current-round credentialed reviewer-decision ledger linked to an approved claim. The current entry approval helper is fail-closed and returns false. The migration branch additionally changed `getReviewedKnowledge` and `getClinicalEvidence` to withhold legacy entries from patient release. Do not re-enable them during porting.

The orchestration model receives only the decision/trace metadata from its tool call, not the clinical evidence corpus. The final validated central result is what the browser formats. Do not pass source text, raw evidence, patient profile data, reviewer notes, or credentials into model context.

## Audit and response contract

The trace stores a trace ID, policy version, decision, reason code, retrieval outcome, minimized tool trace, evidence record IDs, duration, and audit status. It intentionally does not store the raw question, profile, allergies, routine, symptom contents, or full tool arguments.

The public result uses:
- `decision` / `outcome`: `ANSWER`, `CLARIFY`, `INSUFFICIENT_EVIDENCE`, or `ESCALATE`.
- `reason_code`, `trace_id`, and `policy_version`.
- `audit_committed`, `retrieval_decision`, and evidence record IDs/items only when the central gate authorizes them.
- `safe_reply` for non-answer outcomes.

The browser and orchestration layer must validate shape and provenance. A positive model response, tool-loop completion, or HTTP 200 is not sufficient authorization to release an answer.

## Firebase port sequence

1. Put an HTTPS entrypoint behind Firebase Admin ID-token verification with revocation checks and the server-issued `clinic_role` claims defined in `firebase-server-identity.md`.
2. Port the deterministic decision policy as a server-owned module before introducing the model orchestration. Keep the exact early-gate order, allowed decisions, and result validator.
3. Port owner-scoped patient context repositories and test cross-user isolation in the Firebase Emulator Suite.
4. Port the KnowledgeClaim retrieval repository, reviewer credential/decision ledger, source verification, and eligibility policy. Use server-only access for protected review records. Never copy pending/quarantined records into a patient-visible retrieval collection.
5. Port `ProblemSolverTrace` as a server-only audit collection. Require a committed trace before releasing ANSWER.
6. Only after the deterministic service and tests are stable, replace the Base44 AI Gateway with a server-side Google GenAI/Vertex orchestration adapter. Keep API credentials in server-side secret storage; no browser key.
7. Limit the model to the single code-owned decision tool. Do not provide direct database, Drive, external search, or unrestricted tool access. Do not use the model's prose as patient output.
8. Run emulator and staging tests for every early gate, missing context, retrieval failure, invalid central result, audit-write failure, reviewer/tenant isolation, and successful approved-claim response before cutover.

## Current non-migrated dependencies

The agent still relies on Base44 auth, Base44 functions, Base44 AI Gateway, Base44 entities, and server-side service-role reads. The new Firebase identity policy is not yet connected to an Admin SDK verifier. Firestore and Storage rules still deny all client access. No Firebase project or patient/knowledge data has been connected, deployed, or migrated.
