# DermAura by Zabella Global

**Evidence-Governed Personal AI Skincare Agent**  
Built for the **Dubai Create AI Agents Championship** (*Best Personal AI Agent* category).

---

## Overview

**DermAura** (powered by **Zabella Global**) is an educational skincare platform with a code-owned AI orchestration agent. It is designed to help users understand what can be answered from reviewed material, what needs clarification, what lacks sufficient evidence, and what should be directed to in-person professional assessment.

The central decision path is deliberately conservative. The AI model orchestrates one permitted backend action; it does not author the patient-facing scientific answer. The backend validates the request, checks safety and evidence eligibility, records the audit outcome, and returns a bounded decision.

## Current Agent Workflow

The authenticated assistant routes a request through the central code-owned gateway:

- `ANSWER`: only when eligible, traceable, currently approved evidence is available and the required audit record is committed.
- `CLARIFY`: when material context or required inputs are missing, or when a requested product screen is unavailable.
- `INSUFFICIENT_EVIDENCE`: when no eligible reviewed evidence can support an answer or the governed retrieval fails.
- `ESCALATE`: for selected high-priority safety signals or requests outside the educational scope.

The current gateway is identified in code as `zabella_code_problem_solver`. The orchestration model is restricted to one backend tool call, and model-generated text is not used as the patient-facing scientific answer.

**Escalation limitation:** the system displays a fixed notice directing the user to appropriate in-person medical assessment. It does not automatically contact, book, or send a referral to a clinician. Pattern matching is not comprehensive and is not a diagnosis.

## Current Feature Status

### Tonight's Lab — Paused

The Tonight's Lab interface and endpoint exist, but the source-linked, independently reviewed product-rule registry is not active. The current product-screen path returns `UNKNOWN` rather than a GREEN/YELLOW/RED compatibility classification. `UNKNOWN` does not mean safe or unsafe.

Do not present Tonight's Lab as an active product-compatibility checker until its reviewed rule registry, server enforcement, and regression tests are complete.

### Routine Safety Post-Checks — Limited

The routine-generation path has deterministic post-checks for a defined set of implemented ingredient-pair, allergy, prescription-item, and pregnancy-related patterns. This coverage is limited and must not be described as comprehensive or as proof that a generated routine is medically safe.

### Knowledge Governance

Google Drive is an administrator-only source-discovery/intake channel. Drive content is not automatically approved and is not released directly into patient chat.

Patient-facing factual retrieval is restricted to eligible KnowledgeClaim records with verified source identity, traceable direct evidence, verified locators, current credentialed multidisciplinary decisions, and a successful audit path. A database status label by itself does not authorize patient release.

As checked on 7 December 2026, no ReviewerCredential records were registered in the connected Base44 data. Therefore the current data snapshot does not establish an active credentialed reviewer pathway for patient-facing knowledge release.

## Safety & Medical Boundary

DermAura is an educational skincare tool. It does **not** diagnose medical conditions, prescribe medication, or replace a licensed dermatologist. Its pattern-based safeguards cover selected cases only; users must not rely on the system to detect every urgent symptom or every product incompatibility.

Patient Memory is not active. Any future memory capability requires explicit consent, retention, isolation, access, and deletion controls before release.

## Architecture & Quality Assurance

- **Frontend:** React + Vite + Tailwind CSS; English and Arabic interfaces.
- **Backend:** Base44 authenticated serverless functions and governed entities.
- **Decision ownership:** deterministic backend decision gateway; the orchestration model does not write patient-facing scientific content.
- **Audit:** service-role-only `ProblemSolverTrace` records; failed audit writes block evidence-backed release.
- **Tests:** use the current GitHub Actions results on the exact pull-request commit as the source of truth for automated test, lint, build, and backend type-check status. Unit tests do not prove live-agent performance.
- **Live evaluation:** do not present historical evaluation records as current-agent results. A fresh live run must identify `zabella_code_problem_solver` and include the current internal tool trace.

## Commercial & Validation Status

The subscription and clinic-facing model remains a business hypothesis. Pricing, market size, unit economics, task cost, conversion, retention, and willingness to pay require measured evidence. No unmeasured cost or performance estimate should be presented as a validated result.

## Local Development

```bash
npm install
npm test
npm run lint
npm run build
```
