# Zabella Global — AI Agent Card

## 1. Defined task
Process a user's skincare-related question through an evidence-governed decision path and return one of four bounded outcomes: ANSWER, CLARIFY, INSUFFICIENT_EVIDENCE, or ESCALATE.

## 2. Trigger
An authenticated user submits a skincare or skin-health education question in the Zabella assistant or a restricted live-evaluation screen.

## 3. Workflow
1. Receive the original user question and selected language.
2. Authenticate the app user at the backend boundary.
3. Run the code-owned AI Gateway tool loop with one model-callable tool only.
4. Invoke the deterministic central Problem Solver exactly once.
5. Apply safety, user-context, evidence-eligibility, source-identity, and audit gates inside trusted backend functions; product-screen requests stop safely while their rule registry is unavailable.
6. Return the structured central result.
7. Render patient-facing content through the evidence-bound formatter; never display model-authored prose as a factual answer.
8. Preserve a minimized decision and internal-tool trace for evaluation and audit.

## 4. Tools and integrations
- Base44 AI Gateway, through the code-owned `runClinicProblemSolverAgent` backend function.
- The only model-callable tool: `runClinicProblemSolver`.
- Internal backend functions invoked by the central runtime: governed knowledge retrieval and authenticated profile context when required. The separate product-screen endpoint currently returns UNKNOWN until source-linked, independently reviewed rules are active.
- Google Drive discovery remains an admin-only evidence-intake capability and is not available to patient-facing orchestration.
- Agent Evaluation Lab and stored evaluation runs.

No web-search, Drive-search, or direct entity tools are registered in the code-owned patient-facing tool loop.

## 5. Data sources
- Governed KnowledgeClaim / KnowledgeEntry records.
- Verified KnowledgeSource records.
- Credential-bound ReviewNote, ReviewLog, and evidence-preparation records.
- Authenticated user's own profile/log context, only when the central policy requires it.

Google Drive content is not automatically approved evidence.

## 6. Shape
One code-owned Master Agent (`runClinicProblemSolverAgent`) invokes one deterministic decision gateway (`runClinicProblemSolver`). The design is intentionally not represented as ten independent autonomous agents or a platform-managed agent with general-purpose tools.

## 7. Human approval points
- Scientific/source verification.
- Printed-page/locator verification where required.
- Reviewer decisions required by the configured multidisciplinary governance rules.
- Clinical judgment and any action outside educational/cosmetic scope.
- Any future patient-memory capability requiring consent, retention, isolation, or deletion controls.

## 8. When unsure or it fails
- Missing/insufficient evidence → INSUFFICIENT_EVIDENCE.
- Missing information needed for a useful answer → CLARIFY.
- Safety concern or need for in-person clinical assessment → ESCALATE.
- Tool, gateway, authentication, or audit failure → no substantive answer is released.

## 9. Data handling
- Existing authentication and RLS controls remain in force.
- Patient profile data is read only inside authenticated backend functions and is minimized before any model-facing return.
- The model receives only a minimal tool-completion receipt, not the evidence text or profile details.
- The patient-facing chat keeps messages in page memory only; cloud conversation history is not saved in this implementation.
- Google Drive access is read-only and admin-only.
- No patient/private-health data is stored in GitHub fixtures, prompts, or demo evidence.
- Patient Memory is not active.
- Ungoverned legacy clinical records are not used as patient-facing scientific evidence.

## 10. Cost per task
To be measured from actual AI Gateway and backend usage. Do not present an estimate as a tested result.

## 11. Built and planned
### Built / partially built
- Central Problem Solver and evidence-release contract.
- Code-owned AI Gateway orchestration route with a single model-callable tool.
- Authenticated patient-facing UI and shared live-evaluation runner using the code-owned route.
- Product-screening path fails closed: no GREEN/YELLOW/RED compatibility classifications are issued until the governed rule registry is implemented and independently reviewed.
- Intake/profile/routine/result surfaces.
- Governed knowledge and multidisciplinary review architecture.
- Google Drive discovery and source intake.
- Evidence preparation.
- Evaluation Lab and judge-proof projection.
- Safety and access-control boundaries.

### Planned / incomplete
- Full production evidence-review completion with qualified reviewer credentials.
- Synchronization of this PR branch to a supported Base44 development branch and authenticated live verification.
- Persistent patient chat history, pending privacy/consent/isolation/retention/deletion design.
- Additional operational orchestration and follow-up hardening.

## 12. Limitations
- This agent is not a medical diagnosis or prescribing system.
- The code-owned route is implemented on the GitHub feature branch and has not yet been deployed to the live Base44 app.
- Historical live evaluation passes do not certify the current version.
- Google Drive retrieval does not equal approved evidence.
- Some knowledge records still require human review/verification.
- Patient chat history is session-only in this implementation.

## 13. Links
- Working prototype: https://exuberant-derm-aura-glow.base44.app
- Repository: https://github.com/Zubayda1990/dermaura
- Judge-facing demo route: /competition-demo
- Agent evaluation route: /agent-evaluation-lab
