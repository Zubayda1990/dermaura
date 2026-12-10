# Base44 migration inventory

Derived from repository snapshot e001923fa7860c82e6dc41bf65c5c79bba4052b7.

## Entity schemas

The repository contains 37 schema files in base44/entities:

- AgentEvaluationRun
- AppSetting
- CareReminder
- ClaimEvidenceLink
- ClinicalEntry
- ConditionMatrixRecord
- ConditionTaxonomy
- DriveKnowledgeDocument
- DriveKnowledgeSync
- EvidenceGap
- EvidenceItem
- EvidencePreparation
- EvidenceSource
- ExternalEvidenceReview
- GovernanceRule
- GuidelineRecommendation
- HealthClaim
- IngredientRegistry
- JurisdictionProfile
- KnowledgeClaim
- KnowledgeEntry
- KnowledgeQuarantine
- KnowledgeReferenceTable
- KnowledgeSafetyControl
- KnowledgeSource
- OnboardingDropoff
- ProblemSolverTrace
- ProductValidationRecord
- ReviewLog
- ReviewNote
- ReviewRequirement
- ReviewerCredential
- SkinFactorLog
- SkinProfile
- SymptomLog
- User
- VocabularyTerm

## Backend function directories

The repository contains 15 function directories:

- createDriveSourceCandidate
- getAgentContext
- getClinicalEvidence
- getGovernedKnowledge
- getJudgeDemoProof
- getReviewedKnowledge
- importKnowledgeBatch
- prepareDriveEvidence
- record-review-action
- runClinicProblemSolver
- runClinicProblemSolverAgent
- saveContactInquiry
- screenTonightProduct
- searchDriveKnowledge
- syncDriveKnowledgeLibrary

## Frontend integration characteristics

- src/api/base44Client.js creates the Base44 SDK client directly.
- src/lib/AuthContext.jsx reads Base44 public app settings and calls base44.auth.me() and base44.auth.logout().
- The frontend directly references 22 Base44 entity types. A compatibility facade cannot safely be assumed until query, pagination, filtering, ordering, and write contracts are inventoried.
- Browser invocation sites include record-review-action, getGovernedKnowledge, getClinicalEvidence, getReviewedKnowledge, runClinicProblemSolverAgent, getJudgeDemoProof, syncDriveKnowledgeLibrary, searchDriveKnowledge, createDriveSourceCandidate, prepareDriveEvidence, importKnowledgeBatch, saveContactInquiry, create-checkout-session, and delete-account.
- create-checkout-session and delete-account have no matching source directories in base44/functions in this snapshot. Find their authoritative implementation before migration.

## Suggested porting order

1. Environment validation and Firebase CLI rules baseline (done); Firebase client initialization is not implemented.
2. Authentication and user identity.
3. Shared server-side authorization and audit primitives.
4. Governed knowledge, reviewer credential, and review decision services.
5. User-owned non-clinical data repositories (profiles, symptom/factor logs, reminders).
6. Admin-only source intake and review tooling.
7. Deterministic clinic problem-solver agent and evidence retrieval boundary.
8. Contact, billing, account deletion, and remaining integrations.

Do not migrate data or enable patient retrieval merely because a collection or function has been created in Firebase.
