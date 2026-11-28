# Zabella Global — AI Agent Card

## 1. Defined task
Process a user's skincare-related question through an evidence-governed decision path and return one of four bounded outcomes: ANSWER, CLARIFY, INSUFFICIENT_EVIDENCE, or ESCALATE.

## 2. Trigger
A user submits a skincare/skin-health education question to the Zabella agent.

## 3. Workflow
1. Receive the user's question and available context.
2. Apply safety and scope checks.
3. Determine whether the request is answerable, ambiguous, evidence-dependent, or escalation-worthy.
4. Retrieve only eligible governed knowledge.
5. Check evidence status, source provenance, locator status, and review state.
6. Select the bounded decision path.
7. Compose a response within the permitted evidence and safety scope.
8. Preserve the appropriate audit/evaluation trace where the workflow supports it.

## 4. Tools and integrations
- Zabella Global web application.
- Base44 backend functions and governed knowledge entities.
- Google Drive read-only source discovery/intake.
- Evidence preparation and provenance tooling.
- Agent Evaluation Lab and stored evaluation runs.
- Existing review/audit controls.

## 5. Data sources
- Governed KnowledgeClaim / KnowledgeEntry records.
- Verified or reviewable source records.
- EvidencePreparation records.
- Connected Google Drive corpus as a discovery/intake source only until human verification and governance requirements are satisfied.

Google Drive content is not automatically approved evidence.

## 6. Shape
One primary Master Agent (zabella_clinic_advisor) orchestrating bounded modules and tools. The product is intentionally not represented as ten independent autonomous agents.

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
- Technical failure → do not fabricate an answer or evidence; surface the limitation through the appropriate failure path.

## 9. Data handling
- Existing authentication and RLS controls remain in force.
- Google Drive access is read-only.
- No patient/private-health data is stored in GitHub fixtures, prompts, or demo evidence.
- Patient Memory is not active.
- The agent does not use ungoverned legacy clinical records as patient-facing scientific evidence.

## 10. Cost per task
To be measured. Do not present a cost estimate as a tested result until model/tool/hosting usage is measured from the actual implementation.

## 11. Built and planned
### Built / partially built
- Core agent.
- Intake/profile/routine/result surfaces.
- Governed knowledge and review architecture.
- Google Drive discovery and source intake.
- Evidence preparation.
- Evaluation Lab and judge-proof projection.
- Safety and access-control boundaries.

### Planned / incomplete
- Full production evidence-review completion with qualified reviewer credentials.
- Current-version live verification when the Base44 message quota permits it.
- Patient Memory, pending privacy/consent/isolation/deletion review.
- Additional operational orchestration and follow-up hardening.

## 12. Limitations
- The agent is not a medical diagnosis or prescribing system.
- Historical live evaluation passes do not certify the current version.
- Google Drive retrieval does not equal approved evidence.
- Some knowledge records still require human review/verification.
- Live testing of the current version is currently constrained by the Base44 monthly message cap.

## 13. Links
- Working prototype: https://exuberant-derm-aura-glow.base44.app
- Repository: https://github.com/Zubayda1990/dermaura
- Judge-facing demo route: /competition-demo
- Agent evaluation route: /agent-evaluation-lab
