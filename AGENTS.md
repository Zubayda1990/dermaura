# AGENTS.md

## Purpose and authority

This repository contains the Base44 application for **Zabella Digital Clinic**, an evidence-governed AI skincare education product.

This file is the single source of truth for coding agents working in this repository, including Claude, ChatGPT-connected coding tools, and other assistants. Read it before making changes. `CLAUDE.md` points here and must not introduce conflicting rules.

When instructions conflict, apply this priority:
1. The user's explicit request for the current task, unless it conflicts with safety, privacy, or the human-approval controls below.
2. These repository rules and the existing product governance.
3. Existing implementation and conventions, after inspecting them.
4. General agent assumptions.

Do not invent facts, users, data, requirements, features, test results, clinical evidence, or project status. Mark unknowns as unknown and ask for human direction when the uncertainty affects safety, governance, or a material implementation decision.

## Project context

- This is a Base44 application repository. Treat it as user-owned application code.
- Keep changes focused, minimal, reviewable, and consistent with the current architecture.
- Start with `README.md` for local setup, environment variables, and publishing workflow.
- Inspect the relevant implementation, entities/schemas, and tests before changing behavior. Do not assume that a field, entity, route, or API exists without confirming it in the repository or Base44 project.
- The GitHub repository is connected to Base44. The README states that pushed changes are reflected in the Base44 Builder. Treat repository writes as potentially affecting the working app; do not publish or merge changes automatically.

## Product and evidence-governance rules

Zabella is designed to provide skincare education grounded in reviewed evidence. It is not a diagnostic service and must not present itself as a substitute for a qualified healthcare professional.

### Evidence is a gate, not decoration

- Never fabricate a source, author, title, edition, quote, page number, regulatory requirement, clinical finding, or citation.
- Use only evidence that can be traced to the actual source available to the application or reviewer.
- When a claim requires a source locator, verify the source identity and the printed page/locator. Require an explicit direct-evidence status before retrieval or approval. Do not silently substitute a PDF viewer page for a printed page.
- Preserve verbatim evidence separately from paraphrase. Never put invented wording inside quotation marks.
- Make the scope and limitations of evidence visible. Do not generalize a finding beyond the population, body site, ingredient, formulation, use conditions, or context actually supported by its source.
- If a source identity, edition, page locator, or quote cannot be verified, treat the evidence as unverified and do not use it to justify an answer or approval.
- Do not replace a missing reviewed source with model memory or a general web result. External research may be proposed as new evidence, but it must enter the established review process before becoming approved product knowledge.
- Google Drive is a restricted, admin-only discovery source. Only `searchDriveKnowledge` may call `searchDriveCorpus`, after an authenticated `role === "admin"` check. Never call the shared Drive helper from a patient-facing agent path or show Drive file names, excerpts, snippets, or locators in patient chat. Drive content must pass through the governed human-review workflow before any content is released to patients.
- The legacy `ClinicalEntry` dataset has no review status or source provenance in its schema. Until each record is migrated and reviewed through the governed evidence workflow, it may supply selector labels only; it must not supply clinical matches, ingredients, herbs, mechanisms, contraindications, lifestyle recommendations, scores, or patient-facing advice.
- If no reviewed clinical record supports a personalized assessment, stop before the LLM call. Do not generate patient-specific findings, scores, or routines from general model knowledge, an image alone, or unreviewed legacy records.

### Claim review and approval are human-governed

- Never promote, approve, conditionally approve, reject, or otherwise change a knowledge claim's review status automatically.
- Legacy `KnowledgeEntry` records do not yet have a formal credentialed reviewer-decision ledger or a link to a current `KnowledgeClaim`. Never release them to patient retrieval based only on `review_status`, source title, or page locator. The backend retrieval route, central answer filter, and client release gate must all exclude them until a formal workflow links them to a current approved `KnowledgeClaim` or an equivalent current-round credentialed decision with verified source evidence.
- Never edit a claim's scientific wording, evidence, source locator, safety limitation, reviewer decision, or approval status unless the user explicitly asks for that specific change and the required qualified human review remains intact.
- Required reviewer disciplines must be derived from the current governance fields `reviewer_roles_required` and `reviewer_role_required`, deduplicated. Do not bypass a required discipline or treat one reviewer's decision as a substitute for another's.
- A formal decision must be recorded through the protected `record-review-action` backend function. UI-supplied reviewer names and credential references are not proof of identity or qualification.
- A professional may submit a `ReviewerCredential` only from their own authenticated Base44 account; a non-admin account may never register a credential for another user. An administrator may register another professional's credential only after explicitly recording that the professional consented. Every registration records its consent method, time, and actor, and remains `pending` until verified.
- A `ReviewerCredential` must be tied to the authenticated Base44 user id and email, the exact discipline, and the exact credential reference. Only a different administrator may independently verify it by recording the actual verification source and notes. The verifier must be different from both the reviewer and the registrar; for self-submission, the reviewer is also the registrar, so one separate administrator is sufficient. A reviewer must never verify their own credential.
- The canonical credential invariant lives in `base44/shared/reviewerCredentialPolicy.ts`. Both `base44/functions/record-review-action/policy.ts` (reviewer access and decisions) and `base44/functions/getGovernedKnowledge/eligibility.ts` (patient-facing knowledge release) must call this shared policy. Do not add a weaker duplicate check. A usable credential requires explicit consent, a recorded consent timestamp and actor matching the registrar, a valid submission mode (`professional_self_submission` means registrar = reviewer; `admin_attestation` means registrar ≠ reviewer), `verification_status === "verified"`, a verification timestamp, an actual verification-source reference of at least 8 characters, verification notes of at least 15 characters, and a verifier distinct from both reviewer and registrar. The protected verification action must validate and store the verification source and notes; the shared policy must check both fields again at every use.
- Credential records must be written only through the protected `record-review-action` backend. Keep direct entity create/update/delete disabled, and expose a non-admin user's credential status only for that authenticated user's own account.
- Formal decision notes count toward approval only when the protected workflow has committed the audit write and records `audit_log_committed`, `decision_committed`, `reviewer_qualification_verified`, `reviewer_user_id`, and `reviewer_credential_id`. Legacy free-text qualification notes are historical context only; do not silently convert or delete them.
- Treat `KnowledgeClaim.version` as the scientific/evidence snapshot version, not a status-change counter. Preserve it across status-only transitions (`draft` to `in_review`, and `in_review` to a final status). Increment it before collecting new decisions when the reviewed snapshot changes (claim wording, primary source, printed locator, quote, scope, or scope detail), and when reopening starts a new review round.
- Keep direct client writes disabled for `ReviewNote` and `ReviewLog`, and keep claim approval/status/history fields protected from direct writes. Generic evidence notes must continue through the protected note action and must never be marked as verified reviewer decisions.
- A claim cannot become approved or conditional until every required discipline has recorded its own independently verified decision in the current review round.
- The current review-round boundary is also stored in the protected `KnowledgeClaim.review_round_started_at` field. It must be updated with the claim's transition to `in_review` on reopen, so older decisions cannot be reused even if the separate reopen-note audit flag update partially fails.
- A new decision cannot be recorded directly against an `approved`, `conditional`, or `retired` claim. Reopen the claim first to start a new review round.
- A reviewer decision must retain the required audit context: reviewer identity, decision note, qualification reference, verified printed source locator, stored verbatim evidence quote, Arabic wording where required, and safety limitations. Add a source with an explicitly verified identity and an official regulatory source type when regulatory review is required.
- Referral-only claims must never be approved for patient-facing recommendations. Keep referral-only material out of recommendation flows.
- Preserve decision history and audit logs. A decision must not count toward approval until its corresponding ReviewLog entry is written and the protected backend commits the audit-log flag. Do not overwrite one discipline's decision with another's or erase prior decisions when reopening a claim.
- If a source or required reviewer is missing, leave the claim in its existing governed state and report the blocker. Do not manufacture a reviewer, qualification, approval, or missing evidence.

### Agent decision outcomes

Preserve the application's established decision outcomes. Do not invent a new user-facing outcome or collapse distinct outcomes into a generic answer.

- `ANSWER`: use only when currently approved, credential-reviewed knowledge supports the answer and all governance conditions are satisfied. Conditional claims must remain excluded from patient retrieval until a trusted, record-specific applicability evaluator exists and is tested; do not rely on the central answer filter alone, because authenticated users can invoke the retrieval function directly.
- `CLARIFY`: ask the smallest necessary question when missing user context materially affects a safe, relevant response.
- `INSUFFICIENT_EVIDENCE`: withhold a substantive claim when reviewed evidence is missing, inadequate, conflicting, or unverifiable. State the limitation plainly; do not fill the gap with a guess.
- `ESCALATE`: route requests that need a qualified clinician, pharmacist, regulatory reviewer, or other human decision-maker. This includes diagnosis, urgent or concerning symptoms, individualized medical treatment decisions, medication changes, and situations outside the product's approved scope.

When a tool fails, a source cannot be retrieved, or governance state cannot be confirmed, fail safely: do not answer as though verification succeeded. Use the existing insufficient-evidence or escalation path as appropriate.

### Evaluation integrity

- Live evaluation history and scorecards must filter by both `run_mode === "live"` and the current code-owned agent identity. Never count historical runs from the retired managed agent as proof that the current runtime passed a case.

### Patient safety and communication

- Do not diagnose a skin, hair, or nail condition, prescribe medication, change a medication regimen, or claim that an app scan confirms a disease.
- Distinguish general cosmetic education from medical advice. Avoid guarantees, absolute outcomes, and unsupported efficacy or safety claims.
- Escalate potentially serious, worsening, unusual, or persistent symptoms to an appropriate healthcare professional rather than attempting to resolve them with cosmetic guidance.
- Do not imply that a cosmetic ingredient, product, device, or routine is safe for every person or every body site.
- Communicate uncertainty and limitations in clear language. Respond in the user's language where practical.
- Never expose one user's private health information to another user, in logs, examples, prompts, tests, or source-control files.

## Coding and Base44 workflow

- Reuse the existing Base44 SDK client and Vite plugin patterns before introducing new integration paths.
- Reuse existing components, services, entities, and conventions. Avoid parallel implementations of functionality that already exists.
- Keep business rules and access checks enforced in the appropriate backend/governance layer; do not rely only on frontend visibility or prompt wording for critical controls.
- Do not weaken authentication, authorization, audit logging, evidence verification, reviewer requirements, or fail-safe behavior to make a demo pass.
- Do not add dependencies, change dependency versions, alter entity schemas, change production data, or introduce migrations unless the task requires it and the user has authorized the scope.
- Never read out, copy, commit, or expose secret values. Keep `.env.local` and all credentials out of commits. Use placeholders in examples.
- Do not put real patient identifiers or sensitive health information in GitHub, issue text, fixtures, screenshots, or test data.

### Local setup and commands

Follow `README.md` and the Base44 CLI documentation:
- Install dependencies with `npm install`.
- Install/update the Base44 CLI only when needed: `npm install -g base44@latest`.
- Use `base44 dev` for the full local Base44 development environment when the project configuration supports it.
- Use `npm run dev` only for frontend-only work against the hosted Base44 backend.
- Do not invent environment values. For frontend-only work, use local-only `.env.local` values supplied by the project owner.

The current `package.json` defines these validation scripts:
- `npm test`
- `npm run lint`
- `npm run build`
- `npm run typecheck`

Run the checks relevant to the change. For cross-cutting or governance-sensitive changes, run all four when the environment permits. Report exact commands and outcomes. If a check was not run, say so; never claim it passed.

## Git, review, and release controls

- Prefer a clearly named feature branch and a reviewable pull request for repository changes.
- Do not force-push, rewrite shared history, delete branches, or commit directly to the default branch unless the user explicitly authorizes that exact action.
- Do not merge a pull request, publish through Base44, deploy, run a production migration, or modify production records without explicit user authorization.
- Because the README says GitHub pushes are reflected in Base44 Builder, call out that repository changes may affect the connected app. Keep code changes separate from documentation-only changes where practical.
- Before finishing, summarize changed files, behavior affected, checks run, remaining risks, and whether anything was published. Distinguish a proposed change from a completed and verified change.

## Working procedure

For each task:
1. Read this file and `README.md`; read `CLAUDE.md` when using Claude-specific workflows.
2. Inspect the relevant source files, Base44 entities/functions, and tests before editing.
3. State the intended scope briefly. If a material requirement is unknown, do not guess.
4. Make the smallest coherent change. Keep evidence governance and human approval boundaries intact.
5. Run relevant checks from `package.json`.
6. Review the diff for unrelated changes, secrets, generated artifacts, and accidental data/status changes.
7. Report what changed, what did not change, checks and results, and any human decision still required.

## Base44 references

- CLI overview: https://docs.base44.com/developers/references/cli/get-started/overview.md
- Agent skills: https://docs.base44.com/developers/backend/overview/skills.md
- GitHub integration: https://docs.base44.com/Integrations/Using-GitHub
- CLI command reference: https://docs.base44.com/developers/references/cli/commands/introduction

If your agent supports Agent Skills, install or update Base44 skills before Base44-specific work:

```bash
npx skills add base44/skills
```
