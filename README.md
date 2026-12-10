# DermAura by Zabella Global

**Evidence-governed AI for skincare education**  
Built for the **Dubai Create AI Agents Championship**.

---

## Overview

DermAura is a bilingual skincare-education application built around a constrained AI orchestration agent and a deterministic, evidence-governed decision gateway. Its purpose is not to produce a confident answer to every question. It determines whether the current evidence and user context permit an answer, require clarification, require withholding, or call for professional assessment.

## Current agent runtime

The current patient-facing runtime is **`zabella_code_problem_solver`**. The legacy managed-agent identity `zabella_clinic_advisor` is retired and is not the active patient-facing agent.

The authenticated `/assistant` request follows this path:

1. `runClinicProblemSolverAgent` receives the original question and language.
2. The AI Gateway model acts only as an orchestrator. It has one permitted backend tool, `runClinicProblemSolver`, which it must call exactly once.
3. The deterministic decision gateway checks safety and scope, reads the authenticated user's own context only when required, and invokes governed knowledge retrieval for factual questions.
4. The evidence and audit gates decide whether a scientific answer can be released.
5. A deterministic response formatter builds the patient-facing response from the validated backend result. Model-generated prose is not used as the scientific answer.

The patient-facing orchestration path has no web search, Drive search, or direct entity tools.

## Decision outcomes

- **ANSWER** — only when eligible, traceable, currently approved evidence and the required audit checks pass. A narrow, fixed, audited explanation of the clinic's source-conflict policy is also allowed; it is not a scientific answer.
- **CLARIFY** — material context is missing or a feature is unavailable.
- **INSUFFICIENT_EVIDENCE** — eligible reviewed evidence is unavailable, retrieval fails, or a required audit cannot be committed.
- **ESCALATE** — selected high-priority safety signals, medication requests, or requests outside the educational scope require professional assessment.

## Evidence governance and privacy

- Scientific answers require eligible `KnowledgeClaim` records with current verified reviewer credentials, required multidisciplinary decisions, direct evidence, verified printed locators, and committed audit provenance.
- Legacy `KnowledgeEntry` records are excluded from patient-facing scientific answers, even when an older status field says approved.
- Google Drive is a restricted, read-only, admin-only source-discovery and intake channel. Drive content is not automatically approved evidence and is not exposed in patient chat.
- Patient Memory is not active.
- The app does not diagnose, prescribe, change medication, or replace qualified clinical judgment.
- Selected high-priority safety patterns display in-person assessment guidance. Pattern matching is not comprehensive, and the app does not automatically contact or dispatch a clinician.

## Feature status

- **Tonight's Lab:** product-compatibility screening is paused and returns `UNKNOWN` until a source-linked, independently reviewed rule registry is active. `UNKNOWN` does not mean safe or unsafe.
- **Agent Evaluation Lab:** separates deterministic contract tests from live runs. Stored live results count as current-agent proof only when both the runtime identity and `run_mode=live` match.
- **Patient Memory:** inactive pending consent, isolation, retention, and deletion controls.

## Architecture and quality checks

- **Frontend:** React, Vite, Tailwind CSS, Arabic and English.
- **Backend:** Base44 authenticated serverless functions and governed entities.
- **Tests:** run `npm test` for the Vitest suite.
- **Static quality:** `npm run lint`, `npm run build`, `npm run typecheck`.
- **Dependency security:** `npm run audit` checks advisories at moderate severity and above.

A successful unit-test or build run is not a substitute for fresh authenticated live-agent verification. Historical evaluation runs do not certify a later code version. Repository-wide TypeScript diagnostics are tracked separately from the blocking build and test checks.

## Firebase migration status

The repository is in a staged migration foundation phase. Base44 remains the active backend. Firebase is not initialized by the application, and no production data or cloud resources have been migrated. The initial Firestore and Storage rules intentionally deny all client access until collection-level authorization and governance policies are implemented and tested. See the Firebase migration foundation and inventory documents under docs/firebase-migration/.

Run `npm run test:migration-preflight` to validate the Firebase configuration and deny-all rules baseline, and `npm run test:governance-preflight` to verify the legacy patient-release boundary. These source-level checks do not prove deployed Firebase security or replace emulator and live integration tests. Run `npm run test:auth-facade-preflight` to verify client authentication is routed through the staged auth adapter. Run `npm run test` to execute the Firebase decision-core contract tests as part of the existing suite.

## Local development

```bash
npm install
npm run dev
```
