# Zabella Architecture Decisions

> This log records durable engineering decisions for Zabella Digital Clinic.
> `AGENTS.md` is the governing authority. If a decision here conflicts with `AGENTS.md`, the current approved product rules, or a verified security requirement, stop and reconcile it rather than following this log blindly.
>
> **Initial record date:** 2026-11-25
> **Branch:** `docs/project-memory`

## Decision status vocabulary

- **Accepted** — approved target or existing governing rule.
- **Proposed** — design direction that still needs implementation review.
- **Deferred** — intentionally postponed.
- **Superseded** — replaced by a later decision; retain the history.

## D-001 — One shared authority for coding-agent rules

- **Status:** Accepted
- **Decision:** `AGENTS.md` is the single source of truth for all coding agents. `CLAUDE.md` is a concise Claude entry point and must not create conflicting rules.
- **Rationale:** Keep product safety, evidence governance, security, testing, and release controls consistent across assistants.
- **Consequences:** Read `AGENTS.md` before changes. Update Claude-specific instructions only to point to or operationalize the shared rules.

## D-002 — Evidence retrieval is separate from conversational memory

- **Status:** Accepted
- **Decision:** Patient-facing factual skincare claims must continue to come only from `getGovernedKnowledge` and its server-side eligibility rules. User preferences, chat history, model memory, general model knowledge, and external search are not evidence sources.
- **Rationale:** Personalization must never weaken source traceability, reviewed-status requirements, or permitted interpretation limits.
- **Consequences:** Any memory context may influence communication preferences only. It cannot create, upgrade, or substantiate a scientific claim.

## D-003 — Two memory systems must remain independent

- **Status:** Accepted
- **Decision:** Maintain separate memory domains:
  1. **Project memory** — non-sensitive engineering state in repository documentation for coding-agent handoff.
  2. **User preference memory** — account-scoped, consent-based communication preferences in the application.
- **Rationale:** Engineering state and personal user information have different purposes, access controls, retention requirements, and audiences.
- **Consequences:** Never copy patient/user data into GitHub project memory. Never make repository project notes available to clinic users. No shared storage or cross-domain retrieval.

## D-004 — First clinic-memory version is preference-only and opt-in

- **Status:** Proposed
- **Decision:** The first version should store only minimal, non-sensitive preferences such as preferred language, response style/length, and routine presentation format. It must be disabled until the user gives clear affirmative consent.
- **Rationale:** Preference memory provides useful personalization without creating a second repository of health data.
- **Excluded data:** Medical history, diagnoses, medications, allergies, pregnancy/breastfeeding status, symptoms, severity logs, scan images, assessments, clinical matches, scores, raw chat transcripts, and free-text health narratives.
- **Consequences:** Existing clinical data stays in its current governed user-scoped flows. Do not automatically summarize or copy those records into preference memory.

## D-005 — Server-derived identity and strict tenant isolation

- **Status:** Accepted
- **Decision:** Every read/write operation for user memory must derive the authenticated identity from the server-side request context. Never trust a client-supplied user ID or memory owner field.
- **Rationale:** Client-side filtering is not an authorization boundary.
- **Consequences:** Enforce user ownership in backend logic and entity access policies. Fail closed for anonymous, unauthenticated, or mismatched requests. Test cross-account read, write, update, and delete attempts.

## D-006 — User control over memory lifecycle

- **Status:** Proposed
- **Decision:** Provide controls to view, edit, disable, withdraw consent, and delete preference memory. Consent evidence must include the accepted wording/version and relevant timestamps.
- **Rationale:** Users need meaningful transparency and control over persistent personalization.
- **Consequences:** Withdrawal stops future preference-memory reads and writes. Deletion removes the active preference record and derived copies controlled by this feature. Define separate retention behavior for conversation history and any legal/audit records before release.

## D-007 — Do not enable broad automatic agent memory as a shortcut

- **Status:** Accepted for initial release
- **Decision:** Keep the existing agent platform memory setting disabled while implementing and validating the explicit preference-memory store. Reassess platform memory only after verifying exact scope, cross-conversation behavior, deletion, consent, and access isolation.
- **Rationale:** The current agent configuration has `memory_config.enabled: false`; platform memory may not provide the data classification and lifecycle controls required for health-adjacent use.
- **Consequences:** Do not change the agent's memory configuration merely to make the feature appear functional.

## D-008 — No expansion of age eligibility in memory work

- **Status:** Accepted
- **Decision:** Preserve the application's current age eligibility boundary. Do not add memory support for minors as part of this project.
- **Rationale:** User memory introduces additional privacy and consent implications.
- **Consequences:** Verify eligibility at the relevant server boundary; do not infer adult status from missing data.

## D-009 — Documentation changes are isolated and reviewed

- **Status:** Accepted
- **Decision:** Put project-memory documentation on its own branch and submit it for review. Do not write to `main`, repurpose an unrelated PR branch, merge, publish, or deploy automatically.
- **Rationale:** The repository is connected to Base44 Builder, and documentation updates should remain reviewable and separate from application behavior changes.
- **Consequences:** Keep the docs PR Draft until reviewed. No app-code or production-data modifications are part of this documentation task.

## D-010 — Security claims require direct verification

- **Status:** Accepted
- **Decision:** A security review may report only the code paths and tests it actually inspected. An unread or partially inspected authentication handler must be marked unverified.
- **Rationale:** Absence of an observed vulnerability in a subset of files is not proof that the whole authorization path is secure.
- **Consequences:** For PR #2, the `record-review-action` authentication path remains unverified until its complete implementation and relevant tests are inspected. Do not merge or release on an assumed clean result.

---

## D-011 — Preference memory stays disabled until privacy gates pass

- **Status:** Accepted
- **Decision:** The initial preference-memory implementation must remain disabled until the exact consent notice is approved, a retention schedule is approved, and the data-transfer/provider review is completed. Keep the implementation gate closed in both management and agent-retrieval backend paths.
- **Rationale:** A working interface and database schema do not constitute informed consent or complete privacy governance. Users must not begin persistent storage before the required notice and operational controls are approved.
- **Consequences:** The current branch sets the feature and approval gates to `false`. The agent retrieval function returns unavailable without reading preference values. The management GET operation may read only the authenticated owner's record existence and consent state to support withdrawal/deletion controls; it does not return preferences. Save remains blocked while the gates are closed, while withdrawal and deletion remain available. Do not turn the gates on merely to demonstrate the feature. Record the approved consent version, retention terms, and provider/data-transfer assessment before changing these gates.

## D-012 — Self-reported age range is not age verification

- **Status:** Accepted
- **Decision:** The existing `SkinProfile.age_range` enum may be used only to preserve the app's current adult-only product eligibility rule; it must not be described as independent age verification.
- **Rationale:** The existing profile field is user-reported and does not establish a verified date of birth or legal capacity.
- **Consequences:** Before enabling persistent preference memory for production, review and document the product's age-assurance requirements and the lawful consent approach. Do not expand access to minors or infer eligibility from missing/invalid age data.

## D-013 — Jordan privacy notice and processor review are release prerequisites

- **Status:** Accepted
- **Decision:** Keep preference memory disabled until the controller has completed the applicable Jordan Personal Data Protection Law review, including an approved consent/privacy notice, documented purpose and retention, processor/recipient and storage-location inventory, data-transfer assessment, user-rights mechanisms, security controls, and DPIA/DPO determinations where required.
- **Rationale:** The feature is account-linked personal data and the clinic's broader product processes health-related sensitive data. A small preference allowlist does not remove controller duties or establish that provider transfers and processing are lawful.
- **Consequences:** Use `docs/privacy/care-preference-memory-readiness.md` and `docs/privacy/care-preference-memory-consent-draft.md` as review worksheets only. They are not legal approval. Do not invent processor identities, storage regions, retention periods, security guarantees, or transfer bases. Obtain review from the responsible controller/DPO and qualified Jordanian counsel before enabling the gates.

## Decision maintenance

When adding a decision:

1. Assign the next sequential ID.
2. Record its status, decision, rationale, and implementation consequences.
3. Cite the relevant repository path, issue, PR, or verified source where practical.
4. Do not silently rewrite history. Mark old decisions as superseded and link the replacement.
5. Keep user-specific and health information out of this file.
