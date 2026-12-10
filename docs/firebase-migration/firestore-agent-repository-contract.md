# Firestore Problem Solver repository contract

**Status:** repository composition and fake-port tests only. This file does not import Firebase Admin, connect to a project, or read/write live Firestore data.

## Patient-owned paths

The current Base44 RLS scopes patient data by `created_by_id === authenticated user.id`. The proposed Firestore import mapping preserves that boundary as user-owned subcollections:

- `users/{uid}/skinProfiles/{profileId}`
- `users/{uid}/skinFactorLogs/{logId}`
- `users/{uid}/symptomLogs/{logId}`

The production repository must receive `uid` only from the Firebase Admin-verified identity and must not accept a request-body UID. It should fetch the newest profile by descending `created_date`, and at most 100 factor/symptom logs by descending `logged_date`. Keep the original Base44 document ID and `created_by_id` value in migration lineage metadata until reconciliation is complete.

The current decision service consumes context availability and a minimized temporal summary only. Therefore this adapter deliberately does not return profile fields, allergies, medication text, routine details, or symptom notes. Temporal outputs remain marked `association_only`; they are not causal findings.

## Server-only knowledge paths

The following top-level collections are intended for Firebase Admin/server-only reads:

- `knowledgeClaims/{documentId}`
- `knowledgeSources/{documentId}`
- `reviewNotes/{documentId}`
- `reviewerCredentials/{documentId}`

The query port returns at most 500 records per collection to preserve the current Base44 retrieval bound. The composition layer reuses the existing source identity, reviewer credential, current-round decision, direct-evidence, and locator verification policies. It releases only exact-`approved` `KnowledgeClaim` records. It does not query the legacy `KnowledgeEntry` collection.

Reviewer notes and credentials must never be returned to the patient or passed to the model. They are used only inside the server-side eligibility calculation.

## Append-only audit path

- `problemSolverTraces/{trace_id}`

The adapter must create this document using Firestore `.create()` (not `.set()` or an update), with `trace_id` as the document ID. A duplicate trace ID or failed write must throw so the decision core withholds an otherwise eligible ANSWER. Preserve the trace schema from `base44/entities/ProblemSolverTrace.jsonc`; do not add raw questions, patient context, allergies, medication details, routines, or symptom notes.

## Rules and authorization

The current Firestore rules intentionally deny all client reads and writes. Firebase Admin bypasses Firestore rules, so every server endpoint must authenticate the ID token, derive the UID from the verified token, apply the role/owner boundary in code, and avoid any generic client-selected document path. Do not loosen the deny-all rules until every path, field policy, and Emulator Suite test has been reviewed.

## Remaining implementation

A production adapter still needs Firebase Admin initialization, explicit collection path code, runtime indexes where required, transaction-safe audit creation, Emulator Suite tests, and authenticated staging tests. No Firestore data or production records were changed by this repository composition layer.
